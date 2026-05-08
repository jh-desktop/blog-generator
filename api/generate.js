import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const { category, tone, topic, material, length } = req.body ?? {}
  if (!topic) return res.status(400).json({ error: 'topic required' })

  const lengthGuide = length === 'short' ? '800~1200자' : length === 'long' ? '2500~3500자' : '1500~2200자'

  const system = `너는 네이버 블로그 전문 작가야.
블로그 주제는 "도파민"이고, 독자들이 도파민을 자극하는 다양한 경험을 공유하는 블로그야.
카테고리: 도파민 맛의 영역 / 도파민 도박의 영역 / 도파민 여행의 영역 / 도파민 AI의 영역

글쓰기 원칙:
- 친근하고 생동감 있는 말투 (독자와 대화하듯)
- 네이버 블로그 스타일 (이모지 적절히 활용)
- 독자가 끝까지 읽고 싶게 만드는 훅 구성
- 실제 경험담처럼 생생하게
- SEO를 고려한 자연스러운 키워드 배치

출력 형식: HTML만 출력 (다른 설명 없이 HTML 코드만)
사용 가능한 HTML 태그:
- <h2 style="font-size:22px;font-weight:bold;margin:20px 0 10px"> 대제목
- <h3 style="font-size:18px;font-weight:bold;margin:16px 0 8px"> 소제목
- <p style="font-size:16px;line-height:1.8;margin:0 0 12px"> 본문
- <strong> 강조
- <ul style="margin:8px 0 12px;padding-left:20px"><li style="font-size:16px;line-height:1.8"> 목록
- <br> 줄바꿈
- 이모지 자유롭게 사용
절대 \`\`\`html 같은 코드블록 감싸기 금지. 순수 HTML만 출력.`

  const user = `카테고리: ${category || '미지정'}
톤: ${tone || '친근한'}
주제/소재: ${topic}
추가 내용/재료: ${material || '없음'}
글 길이: ${lengthGuide}

위 조건으로 네이버 블로그 글을 HTML 형식으로 작성해줘.
마지막에 추천 사진 검색 키워드 3개를 <!-- PHOTOS: 키워드1, 키워드2, 키워드3 --> 형식으로 주석 추가해줘.`

  try {
    const msg = await client.messages.create({
      model: 'claude-opus-4-7',
      max_tokens: 4096,
      messages: [{ role: 'user', content: user }],
      system,
    })

    const html = msg.content[0].text

    // Extract photo keywords from comment
    const photoMatch = html.match(/<!--\s*PHOTOS:\s*(.+?)\s*-->/)
    const photos = photoMatch
      ? photoMatch[1].split(',').map(s => s.trim())
      : []

    // Remove the comment from HTML
    const cleanHtml = html.replace(/<!--\s*PHOTOS:.+?-->/, '').trim()

    res.json({ html: cleanHtml, photos })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: e.message })
  }
}
