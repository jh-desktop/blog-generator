import { useState, useRef } from 'react'

const DEFAULT_CATEGORIES = [
  '도파민 맛의 영역',
  '도파민 도박의 영역',
  '도파민 여행의 영역',
  '도파민 AI의 영역',
]

const TONES = ['친근한', '유머러스한', '감성적인', '정보성', '자극적인', '솔직한']
const LENGTHS = [
  { key: 'short', label: '단문', sub: '~1200자' },
  { key: 'medium', label: '중문', sub: '~2000자' },
  { key: 'long', label: '장문', sub: '~3500자' },
]

function useCats() {
  const stored = localStorage.getItem('blog_cats')
  const [cats, setCats] = useState(stored ? JSON.parse(stored) : DEFAULT_CATEGORIES)
  const save = (next) => { setCats(next); localStorage.setItem('blog_cats', JSON.stringify(next)) }
  const add = (name) => { if (name && !cats.includes(name)) save([...cats, name]) }
  const remove = (name) => save(cats.filter(c => c !== name))
  return { cats, add, remove }
}

export default function App() {
  const { cats, add: addCat, remove: removeCat } = useCats()
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0])
  const [tone, setTone] = useState('친근한')
  const [length, setLength] = useState('medium')
  const [topic, setTopic] = useState('')
  const [material, setMaterial] = useState('')
  const [newCat, setNewCat] = useState('')

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [copyState, setCopyState] = useState('idle')

  const previewRef = useRef(null)

  const generate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, tone, topic, material, length }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data)
    } catch (e) {
      alert('생성 실패: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  const copyHtml = async () => {
    if (!result) return
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([result.html], { type: 'text/html' }),
          'text/plain': new Blob([result.html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')], { type: 'text/plain' }),
        }),
      ])
    } catch {
      navigator.clipboard.writeText(result.html)
    }
    setCopyState('success')
    setTimeout(() => setCopyState('idle'), 2000)
  }

  const handleAddCat = (e) => {
    e.preventDefault()
    addCat(newCat.trim())
    setNewCat('')
  }

  return (
    <div className="app">
      <header className="header">
        <span style={{ fontSize: '1.3rem' }}>⚡</span>
        <h1>도파민 블로그 생성기</h1>
        <span className="header-sub">Naver 블로그 자동 작성</span>
      </header>

      <aside className="panel-left">
        {/* Category */}
        <div className="section">
          <div className="label">카테고리</div>
          <div className="cat-list">
            {cats.map(c => (
              <div
                key={c}
                className={'cat-tag' + (c === category ? ' active' : '')}
                onClick={() => setCategory(c)}
              >
                {c}
                <span
                  className="cat-del"
                  onClick={e => {
                    e.stopPropagation()
                    removeCat(c)
                    if (category === c) setCategory(cats.filter(x => x !== c)[0] || '')
                  }}
                >✕</span>
              </div>
            ))}
          </div>
          <form className="cat-add" onSubmit={handleAddCat}>
            <input
              className="input"
              placeholder="카테고리 추가..."
              value={newCat}
              onChange={e => setNewCat(e.target.value)}
            />
            <button type="submit" className="btn-copy" style={{ whiteSpace: 'nowrap' }}>추가</button>
          </form>
        </div>

        <div className="divider" />

        {/* Tone */}
        <div className="section">
          <div className="label">톤 / 말투</div>
          <div className="group-btns">
            {TONES.map(t => (
              <button key={t} className={'grp-btn' + (t === tone ? ' active' : '')} onClick={() => setTone(t)}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Length */}
        <div className="section">
          <div className="label">글 길이</div>
          <div className="group-btns">
            {LENGTHS.map(l => (
              <button key={l.key} className={'grp-btn' + (l.key === length ? ' active' : '')} onClick={() => setLength(l.key)}>
                {l.label} <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>{l.sub}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="divider" />

        {/* Topic */}
        <div className="section">
          <div className="label">주제 / 소재 *</div>
          <input
            className="input"
            placeholder="예) 도쿄 라멘 맛집 탐방기"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && generate()}
          />
        </div>

        {/* Material */}
        <div className="section">
          <div className="label">추가 내용 / 재료 (선택)</div>
          <textarea
            className="textarea"
            placeholder={'포함하고 싶은 내용, 에피소드, 정보 등 자유롭게 적어주세요.\n예) 1월 방문, 웨이팅 30분, 곱창 라멘 강추, 가격 1500엔'}
            value={material}
            onChange={e => setMaterial(e.target.value)}
          />
        </div>

        <button
          className="btn-generate"
          onClick={generate}
          disabled={loading || !topic.trim()}
        >
          {loading
            ? <><span className="spinner" />생성 중...</>
            : '✨ 블로그 글 생성'}
        </button>
      </aside>

      <main className="panel-right">
        <div className="preview-header">
          <span className="preview-header-label">
            {result ? `${category} · ${tone} 톤` : '미리보기'}
          </span>
          <div className="preview-header-btns">
            {result && (
              <button
                className={'btn-copy' + (copyState === 'success' ? ' success' : '')}
                onClick={copyHtml}
              >
                {copyState === 'success' ? '✓ 복사 완료!' : '📋 네이버 블로그 복사'}
              </button>
            )}
          </div>
        </div>

        <div className="preview-body" ref={previewRef}>
          {!result && !loading && (
            <div className="preview-empty">
              <div className="icon">✍️</div>
              <p>카테고리, 톤, 주제를 설정하고<br />생성 버튼을 누르면 블로그 글이 완성돼요</p>
            </div>
          )}

          {loading && (
            <div className="preview-empty">
              <div className="icon">⚡</div>
              <p>AI가 블로그 글을 작성하고 있어요...<br />잠시만 기다려주세요</p>
            </div>
          )}

          {result && (
            <>
              <div
                className="blog-content"
                dangerouslySetInnerHTML={{ __html: result.html }}
              />

              {result.photos?.length > 0 && (
                <div className="photos-box">
                  <div className="photos-title">📸 추천 사진 검색어</div>
                  <div className="photos-grid">
                    {result.photos.map(kw => (
                      <a
                        key={kw + '_u'}
                        className="photo-chip"
                        href={`https://unsplash.com/s/photos/${encodeURIComponent(kw)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        🔍 {kw}
                      </a>
                    ))}
                    {result.photos.map(kw => (
                      <a
                        key={kw + '_p'}
                        className="photo-chip"
                        href={`https://www.pexels.com/search/${encodeURIComponent(kw)}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        📷 {kw} (Pexels)
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
