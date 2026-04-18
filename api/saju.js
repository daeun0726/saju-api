import { calculateSaju } from '@orrery/core/saju'

// 오행 매핑 테이블
const OHAENG_MAP = {
  "甲":"목","乙":"목","丙":"화","丁":"화","戊":"토","己":"토",
  "庚":"금","辛":"금","壬":"수","癸":"수",
  "寅":"목","卯":"목","巳":"화","午":"화",
  "辰":"토","戌":"토","丑":"토","未":"토",
  "申":"금","酉":"금","亥":"수","子":"수"
}

const STEM_OHAENG = {
  "甲":"목","乙":"목","丙":"화","丁":"화","戊":"토",
  "己":"토","庚":"금","辛":"금","壬":"수","癸":"수"
}

const SIPSIN_KO = {
  "比肩":"비견","劫財":"겁재","食神":"식신","傷官":"상관",
  "偏財":"편재","正財":"정재","偏官":"편관","正官":"정관",
  "偏印":"편인","正印":"정인","本元":"비견(일간본원)"
}

// 60갑자 테이블
const GANJI_60 = [
  "甲子","乙丑","丙寅","丁卯","戊辰","己巳","庚午","辛未","壬申","癸酉",
  "甲戌","乙亥","丙子","丁丑","戊寅","己卯","庚辰","辛巳","壬午","癸未",
  "甲申","乙酉","丙戌","丁亥","戊子","己丑","庚寅","辛卯","壬辰","癸巳",
  "甲午","乙未","丙申","丁酉","戊戌","己亥","庚子","辛丑","壬寅","癸卯",
  "甲辰","乙巳","丙午","丁未","戊申","己酉","庚戌","辛亥","壬子","癸丑",
  "甲寅","乙卯","丙辰","丁巳","戊午","己未","庚申","辛酉","壬戌","癸亥"
]

// 세운 테이블
const SEWUN_TABLE = {
  2023:"癸卯", 2024:"甲辰", 2025:"乙巳",
  2026:"丙午", 2027:"丁未", 2028:"戊申",
  2029:"己酉", 2030:"庚戌"
}

// 월운 계산 (2026년 4월 = 壬辰 기준)
const BASE_YEAR = 2026, BASE_MONTH = 4, BASE_INDEX = 28
function getWolun(year, month) {
  const diff = (year - BASE_YEAR) * 12 + (month - BASE_MONTH)
  return GANJI_60[((BASE_INDEX + diff) % 60 + 60) % 60]
}

export default function handler(req, res) {
  // CORS 헤더
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST만 허용' })

  try {
    const { year, month, day, hour, minute, gender } = req.body

    // 1. 사주 계산
    const saju = calculateSaju({ year, month, day, hour: hour ?? -1, minute: minute ?? 0, gender })

    // 2. 4주 간지
    const LABELS = ["년주", "월주", "일주", "시주"]
    const 사주4주 = {}
    saju.pillars.forEach((p, i) => { 사주4주[LABELS[i]] = p.pillar.ganzi })

    // 3. 일간
    const 일간stem = saju.pillars[2].pillar.stem
    const 일간 = `${일간stem} (${STEM_OHAENG[일간stem]})`

    // 4. 오행 분포
    const 오행분포 = { 목:0, 화:0, 토:0, 금:0, 수:0 }
    saju.pillars.forEach(p => {
      오행분포[OHAENG_MAP[p.pillar.stem]]++
      오행분포[OHAENG_MAP[p.pillar.branch]]++
    })

    // 5. 십신
    const 십신 = saju.pillars.map((p, i) => ({
      주: LABELS[i],
      천간: SIPSIN_KO[p.stemSipsin] ?? p.stemSipsin,
      지지: SIPSIN_KO[p.branchSipsin] ?? p.branchSipsin
    }))

    // 6. 합충
    const 합충 = []
    const pairs = saju.relations?.pairs ?? {}
    Object.entries(pairs).forEach(([key, val]) => {
      합충.push(`${key}: ${JSON.stringify(val)}`)
    })
    if (합충.length === 0) 합충.push("없음")

    // 7. 세운
    const 올해 = new Date().getFullYear()
    const 세운 = `${SEWUN_TABLE[올해]} (${올해})`

    // 8. 월운 (전월 / 이번달 / 다음달)
    const now = new Date()
    const 월운 = []
    for (let i = -1; i <= 1; i++) {
      let m = now.getMonth() + 1 + i
      let y = now.getFullYear()
      if (m < 1)  { m += 12; y-- }
      if (m > 12) { m -= 12; y++ }
      월운.push(`${getWolun(y, m)} (${m}월)`)
    }

    res.status(200).json({ 사주4주, 일간, 오행분포, 십신, 합충, 세운, 월운 })

  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}