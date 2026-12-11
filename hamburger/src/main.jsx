import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, Dices, RotateCcw, Settings2, Sparkles, X } from 'lucide-react';
import './styles.css';
import './one-screen.css';
import './game.css';

const nodes = {
  bun: { label: 'Bun', jp: 'バンズ', emoji: '🍞', color: '#e9a449', x: 10, y: 50 },
  patty: { label: 'Patty', jp: 'パティ', emoji: '🥩', color: '#9b5a38', x: 30, y: 25 },
  cheese: { label: 'Cheese', jp: 'チーズ', emoji: '🧀', color: '#f1b84b', x: 52, y: 12 },
  lettuce: { label: 'Lettuce', jp: 'レタス', emoji: '🥬', color: '#75a263', x: 52, y: 36 },
  tomato: { label: 'Tomato', jp: 'トマト', emoji: '🍅', color: '#e5533d', x: 52, y: 60 },
  sauce: { label: 'Sauce', jp: 'ソース', emoji: '〰️', color: '#d94d32', x: 52, y: 84 },
  egg: { label: 'Egg', jp: 'たまご', emoji: '🍳', color: '#f1c448', x: 30, y: 68 },
  bacon: { label: 'Bacon', jp: 'ベーコン', emoji: '🥓', color: '#d96b48', x: 30, y: 88 },
  finish: { label: 'Finish', jp: '完成', emoji: '⚑', color: '#efb73e', x: 84, y: 53 },
};
const ingredientAssets = { bun: 'bun-bottom', patty: 'patty', cheese: 'cheese', lettuce: 'lettuce', tomato: 'tomato', sauce: 'sauce', egg: 'egg', bacon: 'bacon' };
// [AI] rise は、その素材の上に次の層を置くときの持ち上げ量。素材の厚みと透明余白を吸収する。
const layerSpecs = {
  'bun-bottom': { rise: 17, scale: 103 }, patty: { rise: 32, scale: 101 }, cheese: { rise: 21, scale: 100 }, lettuce: { rise: 15, scale: 100 },
  tomato: { rise: 18, scale: 92 }, sauce: { rise: 30, scale: 106 }, egg: { rise: 24, scale: 100 }, bacon: { rise: 8, scale: 100 }, 'bun-top': { rise: 0, scale: 100 },
};
const debugLayers = ['bun-top', 'sauce', 'bacon', 'egg', 'cheese', 'lettuce', 'tomato', 'patty', 'bun-bottom'];
const edges = [
  ['bun','patty','0.60','M 15 47 C 20 39, 23 29, 27 27'], ['bun','egg','0.15','M 15 53 C 21 60, 23 68, 27 70'],
  ['bun','bacon','0.15','M 14 55 C 19 75, 23 87, 28 90'], ['bun','finish','0.10','M 14 57 C 28 108, 67 103, 82 62'],
  ['patty','cheese','0.50','M 34 24 C 40 17, 45 15, 49 15'], ['patty','lettuce','0.20','M 34 27 C 41 30, 45 37, 49 39'],
  ['patty','tomato','0.10','M 34 29 C 41 43, 45 58, 49 63'], ['patty','sauce','0.10','M 34 30 C 41 53, 44 78, 49 85'],
  ['patty','bacon','0.05','M 34 31 C 38 56, 33 78, 30 88'], ['cheese','lettuce','0.40','M 52 20 L 52 35'],
  ['cheese','finish','0.30','M 57 16 C 70 17, 79 34, 83 51'], ['lettuce','tomato','0.40','M 52 45 L 52 59'],
  ['lettuce','finish','0.40','M 57 41 C 70 42, 77 49, 83 55'], ['tomato','sauce','0.50','M 52 70 L 52 81'],
  ['tomato','finish','0.50','M 57 66 C 69 65, 78 61, 83 59'], ['sauce','finish','0.60','M 57 87 C 70 82, 77 69, 83 61'],
  ['egg','bacon','0.40','M 30 76 L 30 86'], ['egg','finish','0.20','M 35 71 C 52 68, 71 62, 83 59'],
  ['bacon','sauce','0.30','M 34 90 C 41 90, 44 89, 49 88'], ['bacon','finish','0.60','M 35 92 C 51 99, 72 79, 83 61'],
];
const startState = ['bun'];

function choose(items) { const r = Math.random(); let sum = 0; for (const [key, p] of items) { sum += p; if (r <= sum) return key; } return items.at(-1)[0]; }
function generatePath() {
  const transitions = { bun: [['patty',.6],['egg',.15],['bacon',.15],['finish',.1]], patty: [['cheese',.5],['lettuce',.2],['tomato',.1],['sauce',.1],['bacon',.05]], cheese: [['lettuce',.4],['finish',.3]], lettuce: [['tomato',.4],['finish',.4]], tomato: [['sauce',.5],['finish',.5]], sauce: [['finish',.6]], egg: [['bacon',.4],['finish',.2]], bacon: [['sauce',.3],['finish',.6]] };
  const path = [...startState]; let current = 'bun';
  while (current !== 'finish' && path.length < 8) { current = choose(transitions[current] || [['finish', 1]]); path.push(current); }
  if (path.at(-1) !== 'finish') path.push('finish'); return path;
}

function App() {
  const [path, setPath] = useState(generatePath); const [selected, setSelected] = useState('patty'); const [runs, setRuns] = useState(1); const [isResultOpen, setResultOpen] = useState(false); const [isDebugOpen, setDebugOpen] = useState(false); const [mapMode, setMapMode] = useState('all'); const [focusStep, setFocusStep] = useState(0);
  const [debugValues, setDebugValues] = useState(Object.fromEntries(Object.entries(layerSpecs).map(([asset, spec]) => [asset, { rise: spec.rise, scale: spec.scale }]))); const [copied, setCopied] = useState(false);
  const active = useMemo(() => new Set(path), [path]);
  const focusNode = path[focusStep] || 'bun';
  const focusNext = path[focusStep + 1];
  const visibleNodes = mapMode === 'all' ? new Set(Object.keys(nodes)) : new Set([focusNode, focusNext].filter(Boolean));
  const visibleEdges = mapMode === 'all' ? edges : edges.filter(([from]) => from === focusNode);
  const burgerLayers = useMemo(() => ['bun-top', ...path.slice(1, -1).reverse().map(key => ingredientAssets[key]), 'bun-bottom'], [path]);
  const layerBottoms = useMemo(() => { let offset = 0; const bottoms = new Array(burgerLayers.length); for (let i = burgerLayers.length - 1; i >= 0; i -= 1) { bottoms[i] = offset; offset += debugValues[burgerLayers[i]].rise; } return bottoms; }, [burgerLayers, debugValues]);
  const debugLayerBottoms = useMemo(() => { let offset = 0; const bottoms = new Array(debugLayers.length); for (let i = debugLayers.length - 1; i >= 0; i -= 1) { bottoms[i] = offset; offset += debugValues[debugLayers[i]].rise; } return bottoms; }, [debugValues]);
  const updateDebugValue = (asset, key, value) => setDebugValues(values => ({ ...values, [asset]: { ...values[asset], [key]: Number(value) } }));
  const copyDebugValues = async () => { await navigator.clipboard.writeText(JSON.stringify(debugValues, null, 2)); setCopied(true); window.setTimeout(() => setCopied(false), 1400); };
  const generate = () => { setPath(generatePath()); setRuns(v => v + 1); setResultOpen(true); };
  useEffect(() => {
    if (mapMode !== 'focus') return undefined;
    setFocusStep(0);
    const timer = window.setInterval(() => setFocusStep(step => (step + 1) % Math.max(path.length - 1, 1)), 1500);
    return () => window.clearInterval(timer);
  }, [mapMode, path]);
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><span className="brand-mark">☰</span><span>BURGER <i>/</i> MARKOV</span></div><div className="topbar-note">具材の状態遷移</div><button className="debug-open" onClick={()=>setDebugOpen(true)}><Settings2 size={15}/> 調整</button><div className="run-count"><Sparkles size={15}/> {String(runs).padStart(2,'0')} 回</div></header>
    <main className="layout">
      <section className="map-panel" id="map"><div className="game-hud"><div className="game-title"><span className="pixel-mark">✦</span><div><strong>バーガーラン</strong><small>マルコフキッチン / レベル 01</small></div></div><div className="mission"><span>ミッション</span><b>ゴールフラッグを目指せ</b></div><div className="score"><span>スコア</span><b>{String((runs - 1) * 100).padStart(4,'0')}</b></div></div><div className="section-head"><div><div className="kicker">リアルタイム遷移モデル</div><h2>具材の状態遷移</h2></div><div className="map-tools"><div className="map-mode" role="group" aria-label="マルコフ図の表示モード"><button className={mapMode === 'all' ? 'active' : ''} onClick={()=>setMapMode('all')}>全体マップ</button><button className={mapMode === 'focus' ? 'active' : ''} onClick={()=>setMapMode('focus')}>次のノード</button></div><div className="legend"><span className="dot selected-dot"/> 選択中 <span className="dot path-dot"/> 今回の経路</div></div></div><div className={`map-canvas map-${mapMode}`}><div className="map-corner-label">{mapMode === 'all' ? 'ノードマップ // 全体表示' : `ノードマップ // ${nodes[focusNode].jp} の次`}</div><svg viewBox="0 0 100 110" preserveAspectRatio="none" className="edges" aria-label="具材の状態遷移図"><defs><marker id="arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5" fill="none" stroke="currentColor" strokeWidth=".8"/></marker></defs>{visibleEdges.map(([from,to,p,d]) => <g key={from+to} className={visibleNodes.has(from)&&visibleNodes.has(to) ? 'edge active-edge' : 'edge'}><path d={d} markerEnd="url(#arrow)"/><text x={(nodes[from].x+nodes[to].x)/2} y={(nodes[from].y+nodes[to].y)/2-2}>{p}</text></g>)}</svg>{Object.entries(nodes).map(([key,n]) => <button key={key} className={`node ${selected===key?'selected':''} ${active.has(key)?'on-path':''} ${visibleNodes.has(key)?'node-visible':'node-hidden'} ${key === focusNode ? 'focus-node' : ''}`} style={{left:`${n.x}%`,top:`${n.y}%`, '--node-color':n.color}} onClick={()=>{setSelected(key); if (mapMode === 'focus') setFocusStep(Math.max(path.indexOf(key), 0));}}><span className="node-emoji">{n.emoji}</span><span>{n.label}</span><small>{n.jp}</small></button>)}</div><div className="map-footer"><span><span className="tiny-swatch"/> 遷移確率 = 線の重み</span><span>{mapMode === 'focus' ? `${nodes[focusNode].jp} → 次の具材を表示中` : '状態をクリックして詳細を見る'}</span></div><button className="generate game-cta" onClick={generate}><RotateCcw size={18}/> バーガーを生成する</button></section>
    </main>
    {isResultOpen && <div className="modal-backdrop" role="presentation" onClick={(event)=>{if(event.target===event.currentTarget)setResultOpen(false)}}><section className="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title"><button className="close-modal" aria-label="結果を閉じる" onClick={()=>setResultOpen(false)}><X size={20}/></button><div className="modal-kicker"><Dices size={16}/> GENERATED PATH</div><h2 id="result-title">Current recipe</h2><div className="modal-content"><div className="burger-visual"><div className="ingredient-stack" aria-label="具材を積み重ねたハンバーガー">{burgerLayers.map((asset, index)=><img key={`${asset}-${index}`} src={`/ingredients/${asset}.png`} alt="" style={{'--layer-bottom': `${layerBottoms[index]}px`, '--layer-depth': burgerLayers.length - index, '--layer-scale': debugValues[asset].scale / 100}} className={`ingredient-layer layer-${asset}`}/>)}</div><span>具材を一枚ずつ積み重ねた一皿</span></div><div className="path-list"><div className="path-title">今回の遷移 <span>{path.length - 1} steps</span></div>{path.map((key,i)=><div className="path-row" key={key+i}><span className="path-number">{String(i+1).padStart(2,'0')}</span><span className="path-ingredient">{nodes[key].jp}</span>{i<path.length-1 && <ArrowRight size={14}/>}</div>)}</div></div><button className="generate modal-generate" onClick={generate}><RotateCcw size={18}/> もう一度生成する</button></section></div>}
    {isDebugOpen && <div className="debug-backdrop"><section className="debug-screen" role="dialog" aria-modal="true" aria-labelledby="debug-title"><header className="debug-header"><div><div className="modal-kicker"><Settings2 size={15}/> LAYER DEBUGGER</div><h2 id="debug-title">素材の配置を調整</h2></div><div className="debug-actions"><button className="copy-debug" onClick={copyDebugValues}>{copied ? 'コピーしました' : '結果をコピー'}</button><button className="close-modal" aria-label="調整画面を閉じる" onClick={()=>setDebugOpen(false)}><X size={20}/></button></div></header><div className="debug-body"><div className="debug-preview"><div className="debug-preview-label">LIVE PREVIEW / ALL INGREDIENTS</div><div className="ingredient-stack">{debugLayers.map((asset,index)=><img key={`debug-${asset}-${index}`} src={`/ingredients/${asset}.png`} alt="" style={{'--layer-bottom': `${debugLayerBottoms[index]}px`, '--layer-depth': debugLayers.length - index, '--layer-scale': debugValues[asset].scale / 100}} className={`ingredient-layer layer-${asset}`}/>)}</div><button className="generate" onClick={()=>setDebugValues(Object.fromEntries(Object.entries(layerSpecs).map(([asset, spec]) => [asset, { rise: spec.rise, scale: spec.scale }]))) }><RotateCcw size={16}/> 初期値に戻す</button></div><div className="debug-controls">{Object.keys(layerSpecs).map(asset=><div className="debug-row" key={asset}><div className="debug-row-title"><strong>{asset}</strong><span>{debugValues[asset].rise}px / {debugValues[asset].scale}%</span></div><label>次の層を上げる量<input type="range" min="0" max="80" step="1" value={debugValues[asset].rise} onChange={event=>updateDebugValue(asset,'rise',event.target.value)}/></label><label>表示倍率<input type="range" min="70" max="130" step="1" value={debugValues[asset].scale} onChange={event=>updateDebugValue(asset,'scale',event.target.value)}/></label></div>)}</div></div></section></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
