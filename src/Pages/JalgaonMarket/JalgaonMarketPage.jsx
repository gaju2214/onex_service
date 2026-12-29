import { memo, useEffect } from 'react'
import './jalgaonmarket.css'
import { startEngine } from './engine.js'

// News reel maker (React version of public/jalgaonmarket/index.html, which stays as it is).
// The page is rendered by React; the canvas drawing, preview and MP4 export live in engine.js and
// attach to the elements below by id. The markup never re-renders, so the engine can show and hide
// fields (class "hide") without React undoing it.

const Markup = memo(function Markup() {
  return (
    <>
      <header><div><h1>News reel maker</h1><p>Clip + voice-over + headline → branded reel in about a minute</p></div></header>
      <main>
      <section className="stage">
      <div className="tabs" role="tablist"><button className="tab on" id="mReel" type="button">Reel (video 9:16)</button><button className="tab" id="mSplit" type="button">Video + Photo (9:16)</button><button className="tab" id="mDual" type="button">2 Videos (9:16)</button><button className="tab" id="mPost" type="button">Post (photo 4:5)</button></div>
      <canvas id="cv" width="1080" height="1920" aria-label="Reel preview"></canvas>
      <div id="postCtl" className="hide"><div className="row"><button className="btn go" id="savePost" type="button">⬇ Download image (JPG)</button></div><p id="postNote" style={{ color: "var(--mut)", fontSize: "14px" }}>1080×1350, Instagram's 4:5 portrait post size.</p></div>
      <div id="reelCtl">
      <div className="row">
      <button className="btn" id="playBtn" type="button">▶ Preview with sound</button>
      <button className="btn go" id="exportBtn" type="button">Export reel</button>
      </div>
      <div className="bar"><i id="prog"></i></div>
      <p id="status">Add a clip to start. Keep this tab open in front while it exports, because export runs in real time.</p>
      <div id="outWrap">
      <video id="outVid" controls playsInline></video>
      <div className="row"><button className="btn go" id="saveBtn" type="button">⬇ Download video</button></div>
      <p id="saveNote" style={{ color: "var(--mut)", fontSize: "14px" }}></p>
      </div>
      </div>
      </section>


      <section>
      <div className="panel">
      <h2>Today's story</h2>
      <p>Change these for every video.</p>
      <div className="grid">
      <label data-m="reel post split dual" className="full">Template look<select defaultValue="jm" id="look"><option value="jm">JalgaonMarket blue (new)</option><option value="classic">Classic</option></select></label>
      <label data-m="reel split dual" data-look="jm" className="full">Video box size (small / big)<input type="range" id="vSize" min="40" max="120" defaultValue="100" /></label>
      <label data-m="dual" data-look="jm" className="full hide">Second video box size (small / big)<input type="range" id="v2Size" min="40" max="120" defaultValue="100" /></label>
      <label data-m="reel split dual" data-look="jm" className="full">Video position (up / down)<input type="range" id="vPos" min="0" max="100" defaultValue="50" /></label>
      <label data-m="dual" data-look="jm" className="full hide">Second video position (up / down)<input type="range" id="v2Pos" min="0" max="100" defaultValue="50" /></label>
      <label data-m="post" data-look="jm" className="chk full hide"><input type="checkbox" id="pFull" /> Full-screen photo above the headline (no box)</label>
      <label data-m="split" data-look="jm" className="chk full hide"><input type="checkbox" id="sFull" /> Full-screen photo below the headline (no box)</label>
      <label data-m="post" data-look="jm" className="full hide">Photo size (zoom out / in)<input type="range" id="pSize" min="40" max="160" defaultValue="100" /></label>
      <label data-m="reel post split dual" data-look="jm" className="full">Headline section size (smaller / bigger)<input type="range" id="hSize" min="70" max="135" defaultValue="100" /></label>
      <label data-m="reel post split dual" data-look="jm">Border thickness<input type="range" id="bdW" min="0" max="24" defaultValue="4" /></label>
      <label data-m="reel post split dual" data-look="jm">Border colour<input type="color" id="bdC" defaultValue="#86AEF5" /></label>
      <label data-m="post split" className="full hide">Photo<input type="file" id="photoIn" accept="image/*" /></label>
      <label data-m="post" data-look="classic" className="hide">Post style<select id="pStyle"><option value="breaking">Breaking news</option><option value="daily">Daily update</option></select></label>
      <label data-m="post split" className="hide">Photo position (up / down)<input type="range" id="pPos" min="0" max="100" defaultValue="40" /></label>
      <label data-m="post" data-look="classic" className="full hide">Short detail line (optional)<textarea id="detail" style={{ minHeight: "60px" }} defaultValue={"दुपारी तीन वाजेपासून शहरात जोरदार पाऊस, नागरिकांनी सतर्क राहावे"} /></label>
      <label data-m="reel split dual" className="full">Video clip<input type="file" id="vidIn" accept="video/*" /></label>
      <label data-m="dual" className="full hide">Second video (bottom)<input type="file" id="vid2In" accept="video/*" /></label>
      <label data-m="reel split dual" className="full">Voice-over / audio (optional)<input type="file" id="audIn" accept="audio/*,video/*" /></label>
      <label className="full">Headline<textarea id="headline" defaultValue={"जळगाव शहरात मुसळधार पाऊस, अनेक रस्त्यांवर पाणी साचले"} /></label>
      <label data-look="classic" className="full">Headline style<select defaultValue="original" id="hStyle"><option value="original">Original</option><optgroup label="New designs"><option value="highlight">Highlighted lines</option><option value="ribbon">TV news ribbon</option><option value="outline">Big outline text, no box</option><option value="card">Shadow card</option><option value="twotone">Two-tone block</option></optgroup><optgroup label="Colour changes"><option value="colour">Main colour box, white text</option><option value="yellow">Accent colour box, dark text</option><option value="black">Black box, accent colour text</option><option value="glass">See-through dark box, white text</option></optgroup></select></label>
      <label>Place<input type="text" id="place" defaultValue="जळगाव" /></label>
      <label>Date on the reel<input type="date" id="dateIn" /></label>
      <label>Ticker line<input type="text" id="ticker" defaultValue="जळगाव जिल्ह्यातील प्रत्येक बातमी सर्वात आधी" /></label>
      <label data-m="reel split dual" className="chk"><input type="checkbox" id="breaking" defaultChecked /> Breaking badge</label>
      <label data-m="reel split dual" className="chk"><input type="checkbox" id="outro" defaultChecked /> Follow card at end</label>
      <label data-m="reel" data-look="classic" className="full">Headline &amp; ticker position (up / down)<input type="range" id="rPos" min="0" max="100" defaultValue="76" /></label>
      <label data-m="split dual" className="full hide">Headline position (up / down)<input type="range" id="sPos" min="0" max="100" defaultValue="50" /></label>
      <label data-m="post" data-look="classic" className="full hide">Headline panel position (up / down)<input type="range" id="pPanel" min="0" max="100" defaultValue="77" /></label>
      <label data-m="reel split dual">Clip framing<select id="fit"><option value="blur">Fit, blurred background (good for horizontal clips)</option><option value="cover">Fill the screen (crop)</option></select></label>
      <label data-m="reel split dual">Length<select id="lenMode"><option value="auto">Voice-over length if added, else clip length</option><option value="video">Clip length</option></select></label>
      <label data-m="reel split dual">Clip's own sound<input type="range" id="vVol" min="0" max="1" step="0.05" defaultValue="0.25" /></label>
      <label data-m="dual" className="hide">Second video's own sound<input type="range" id="v2Vol" min="0" max="1" step="0.05" defaultValue="0.25" /></label>
      <label data-m="reel split dual">Voice-over volume<input type="range" id="aVol" min="0" max="1.5" step="0.05" defaultValue="1" /></label>
      </div>
      <p className="small">The headline above is a sample. Replace it with your story.</p>
      </div>

      <div className="panel">
      <h2>Instagram caption</h2>
      <p>Built from the headline, place and your hashtags. Edit it before copying if you want.</p>
      <textarea id="caption" defaultValue={""} />
      <div className="row"><button className="btn" id="copyBtn" type="button">Copy caption</button></div>
      </div>

      <div className="panel">
      <h2>Channel branding</h2>
      <p>Set this once. It's saved in this browser and used for every reel.</p>
      <div className="grid">
      <label className="full">Logo (your Jalgaon Market logo is built in; upload only to replace it)<input type="file" id="logoIn" accept="image/*" /></label>
      <label>Channel name<input type="text" id="chName" defaultValue="Jalgaon Market" /></label>
      <label>Instagram handle<input type="text" id="handle" defaultValue="@jalgaonmarket" /></label>
      <label>Marathi name (blue look)<input type="text" id="chMr" defaultValue="जळगांव मार्केट" /></label>
      <label>Tagline (blue look)<input type="text" id="chTag" defaultValue="Daily update" /></label>
      <label>Pill text (blue look)<input type="text" id="pillTxt" defaultValue="NEWS" /></label>
      <label>Badge text<input type="text" id="badgeTxt" defaultValue="ब्रेकिंग न्यूज" /></label>
      <label>Daily update label<input type="text" id="dailyTxt" defaultValue="दैनिक अपडेट" /></label>
      <label>Follow card text<input type="text" id="followTxt" defaultValue="अशाच बातम्यांसाठी फॉलो करा" /></label>
      <label>Main colour<input type="color" id="c1" defaultValue="#0149c9" /></label>
      <label>Accent colour<input type="color" id="c2" defaultValue="#ffd400" /></label>
      <label className="full">Hashtags<input type="text" id="tags" defaultValue="#Jalgaon #JalgaonNews #जळगाव #जळगावबातम्या #MarathiNews #Maharashtra" /></label>
      </div>
      </div>
      </section>
      </main>
    </>
  )
})

const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;800&display=swap'

export default function JalgaonMarketPage() {
  useEffect(() => {
    const oldTitle = document.title
    document.title = 'News reel maker'
    if (!document.querySelector(`link[href="${FONT_HREF}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = FONT_HREF
      document.head.appendChild(link)
    }
    const stop = startEngine()
    return () => {
      stop()
      document.title = oldTitle
    }
  }, [])

  return (
    <div className="jm-root" lang="mr">
      <Markup />
    </div>
  )
}
