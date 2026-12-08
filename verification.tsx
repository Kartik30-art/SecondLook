"use client";
import {useEffect,useState} from "react";
import {Radio,Phone,Clock3,Mountain,FlaskConical,RotateCcw,ListOrdered,SlidersHorizontal,ClipboardList,ExternalLink,Download,CloudRain,MapPin,Info} from "lucide-react";
import {assess,attempt,budget,cases,channelFor,clock,compare,evidence,ids,locationName,metrics,order,policies,run,trigger,type Call,type Case,type Channel,type Evidence,type Id} from "../lib/triage";
import {street,type Place} from "../lib/desk";
import {Modal} from "./desk-dialogs";
import {DistrictMap} from "./district-map";

type Pick={id:Id;channel:Channel};
type Save={index:number;books:Record<string,Pick[]>};
const blank:Save={index:0,books:{}};
const key="secondlook-v2-callbook";
function loadBook():Save{
 try{const v=JSON.parse(localStorage.getItem(key)||"null");if(v&&Number.isInteger(v.index)&&cases[v.index]&&v.books&&typeof v.books==="object")return v;}catch{}
 return blank;
}
function recover(c:Case,choices:Pick[]|undefined){
 const log:Call[]=[];
 if(Array.isArray(choices))for(const item of choices.slice(0,budget)){
  if(!item||!ids.includes(item.id)||!["Radio","Phone"].includes(item.channel))break;
  const a=attempt(c,log,item.id,item.channel);if(!a)break;log.push(a);
 }
 return log;
}
function Trace({e}:{e:Evidence}){
 const point=(n:number,i:number)=>(8+i*94)+","+(65-n*1.38);
 const points=e.rates.map(point).join(" ");
 return <div className="trace"><div><b>Local rain replay</b><small>Simulated · mm/h</small></div>
 <svg viewBox="0 0 300 76" role="img" aria-label={"Rain rates at ten-minute intervals: "+e.rates.join(", ")}><polygon points={"8,72 "+points+" 290,72"} fill="#d9ebe0"/><line x1="0" x2="300" y1={65-trigger*1.38} y2={65-trigger*1.38} stroke="#bc915c" strokeDasharray="4 4"/><polyline points={points} stroke="#38795e" fill="none" strokeWidth="2.5"/>{e.rates.map((n,i)=><circle key={i} cx={8+i*94} cy={65-n*1.38} r="3" fill="#39745e"/>)}</svg><div className="times">{["08:00","08:10","08:20","08:30"].map(t=><span key={t}>{t}</span>)}</div></div>;
}
function EvidenceCard({c,e,log,close,call}:{c:Case;e:Evidence;log:Call[];close:()=>void;call:(v:Channel)=>void}){
 const f=assess(e,log),past=log.filter(a=>a.id===e.id);
 const [channel,setChannel]=useState<Channel>(channelFor(e,log));
 return <Modal title={e.name} close={close}><div className="detail inspection"><div className="detailmeta"><span className="mono">IDK / {e.id}</span><span className="badge due">{f.label}</span></div><p className="why">{f.why}</p>
 <div className="facts"><div><Clock3/>Last field check<strong>{clock(e.verified)} IST</strong></div><div><Radio/>Station feed<strong>{e.feed}</strong></div></div><Trace e={e}/><p className="small">Exercise threshold {trigger} mm/h. {e.cross===null?"Below threshold in all four windows.":"Crossed at "+clock(e.cross)+" IST."}</p>
 <div className="contextbit"><Mountain/><div><b>Nearby terrain · {e.slope}°</b><small>90th-percentile slope inside 1 km of the reporting point, derived from elevation data.</small></div></div>
 <div className="contextbit"><CloudRain/><div><b>Recorded antecedent rain · {e.prior} mm</b><small>IMD grid centred at {e.centre}. Three completed days, {c.day+5}–{c.day+7} August 2018.</small></div></div>
 <a className="streetlink" href={street(e.lat,e.lng)} target="_blank" rel="noreferrer"><MapPin size={16}/>Google Street View <ExternalLink size={12}/></a>
 {log.length<budget&&!f.field&&past.length<2&&<div className="callform"><b>Contact channel</b><div className="pickchannel">{(["Radio","Phone"] as Channel[]).map(k=><button key={k} disabled={past.some(a=>a.channel===k)} aria-pressed={channel===k} onClick={()=>setChannel(k)}>{k==="Radio"?<Radio size={15}/>:<Phone size={15}/>} {k}</button>)}</div><small>Each attempt uses one call, including an unanswered call.</small><button className="primary" onClick={()=>call(channel)}><Radio size={16}/>Place simulated call</button></div>}</div></Modal>;
}
export function Verification({openLab,jump}:{openLab:()=>void;jump:number|null}){
 const [state,setState]=useState<Save>(blank),[ready,setReady]=useState(false),[focus,setFocus]=useState<Id|null>(null),[all,setAll]=useState(false),[reset,setReset]=useState(false);
 useEffect(()=>{const v=loadBook();setState(jump===null?v:{...v,index:jump});setReady(true);},[jump]);
 useEffect(()=>{if(ready)try{localStorage.setItem(key,JSON.stringify(state));}catch{}},[state,ready]);
 const c=cases[state.index]??cases[0],log=recover(c,state.books[c.number]),queue=order(c,log),next=queue[0],f=assess(next,log),last=log.at(-1),done=log.length===budget;
 const base=order(c,log,"Overdue first")[0],m=metrics(c,log),bm=metrics(c,run(c,"Overdue first"));
 const rows:Place[]=ids.map(id=>{const e=evidence(c,id),a=assess(e,log);return {...e,status:a.field?(a.field.outcome==="Assistance requested"?"help":"clear"):a.tier>=2?"unknown":a.late?"due":"clear"};});
 function change(index:number){setState(s=>({...s,index}));setAll(false);setFocus(null);}
 function dial(channel:Channel){
  if(!focus||done)return;const a=attempt(c,log,focus,channel);if(!a)return;
  setState(s=>({...s,books:{...s.books,[c.number]:[...log.map(({id,channel})=>({id,channel})),{id:a.id,channel:a.channel}]}}));setFocus(null);
 }
 function restart(){setState(s=>({...s,books:{...s.books,[c.number]:[]}}));setReset(false);}
 return <div className="vdesk"><div className="runbar"><label><SlidersHorizontal size={16}/><span>Exercise</span><select aria-label="Choose exercise" value={c.number} onChange={e=>change(Number(e.target.value))}>{cases.map(s=><option key={s.number} value={s.number}>{s.title}</option>)}</select></label>
 <div className="budget"><b>{budget-log.length} {budget-log.length===1?"call":"calls"} left</b>{[0,1,2].map(i=><i className={i<log.length?"spent":""} key={i}/>)}</div>{log.length>0&&<button className="square" title="Restart this drill" onClick={()=>setReset(true)}><RotateCcw/></button>}</div>
 <section className="decision"><div className="terrainprint"/><div className="decisionbody"><div className="cap"><i/>{done?"EXERCISE COMPLETE":"NEXT VERIFICATION"} <span>/</span> {clock(510+3*log.length)} IST</div><h2>{done?"Three calls logged.":(f.changed&&f.tier!==4?"Recheck ":"Contact ")+next.name+"."}</h2><p>{done?"You reached "+m.found+" of "+m.total+" urgent villages. Overdue-first reached "+bm.found+" on the same drill.":f.why+(base.id!==next.id?" Overdue-first would call "+base.name+".":"")}</p><button className="heroaction" onClick={()=>done?openLab():setFocus(next.id)}>{done?<FlaskConical size={16}/>:<Radio size={16}/>} {done?"Compare strategies":"Review next call"}</button></div><span className="atlascredit"><Mountain size={13}/> IDUKKI HIGHLANDS · ELEVATION MODEL</span></section>
 {last&&<div className="replaynotice" role="status"><Radio size={16}/><span><b>{locationName(last.id)}</b> · {last.outcome}{last.lead?" · New road report for "+locationName(last.lead):""}</span><time>{clock(last.at)} IST</time></div>}
 <div className="decisiongrid"><DistrictMap rows={rows} onChoose={s=>setFocus(s as Id)} exercise selected={done?undefined:next.id}/>
 <section className="panel ranking"><header className="panelhead"><h2><ListOrdered/>Contact order</h2><span className="quiet">{done?"Final state":"Next calls"}</span></header><div className="rankbody">{queue.slice(0,all?8:3).map((e,i)=>{const a=assess(e,log);return <button key={e.id} className={"rankline "+(i===0?"lead":"")} onClick={()=>setFocus(e.id)}><i className="ord">{String(i+1).padStart(2,"0")}</i><span><b>{e.name}</b><small>{a.label}</small><em><Clock3 size={12}/>{clock(e.verified)} last check</em></span><strong>{e.rate} <small>mm/h</small></strong></button>;})}</div><button className="more" onClick={()=>setAll(!all)}>{all?"Show first three":"Show all "+queue.length+" candidates"}</button></section></div>
 <div className="bottomgrid"><section className="panel"><header className="panelhead"><h2><ClipboardList/>Call record</h2><span className="quiet">{log.length} / 3 attempts</span></header>{!log.length?<div className="callentry"><Radio/><div><b>Your first call starts the record.</b><small>Choose a village to review the evidence and try radio or phone.</small></div></div>:log.map((a,i)=><div className="callentry" key={i}><i className="ord">{i+1}</i><div><b>{locationName(a.id)}</b><small>{a.channel} · {a.outcome}{a.lead?" · Access report for "+locationName(a.lead):""}</small></div><time>{clock(a.at)}</time></div>)}</section>
 <section className="fieldcontext"><div className="cap"><Mountain size={16}/> FIELD CONTEXT</div><h3>{c.day+8} Aug 2018 · Idukki</h3><p>Real terrain and historical daily IMD rainfall. Short rain bursts, station signals and call outcomes are simulated.</p><button className="textbtn" onClick={openLab}>Explore the strategy test</button></section></div>
 {focus&&<EvidenceCard key={c.number+focus+log.length} c={c} e={evidence(c,focus)} log={log} close={()=>setFocus(null)} call={dial}/>}
 {reset&&<Modal title="Restart this drill?" close={()=>setReset(false)}><div className="detail"><p>Restart this exercise with three calls. Other drills and the field journal will keep their records.</p><footer><button className="secondary" onClick={()=>setReset(false)}>Cancel</button><button className="primary" onClick={restart}>Restart drill</button></footer></div></Modal>}</div>;
}
const results=policies.map(compare);
function download(){
 const rows=[["Exercise","Strategy","Urgent","Reached","First urgent contact","Unanswered","Call 1","Call 2","Call 3"],...results.flatMap(r=>r.rows.map(t=>[t.c.title,r.p,t.total,t.found,t.first??"missed",t.unanswered,...t.calls.map(a=>locationName(a.id)+" / "+a.channel+" / "+a.outcome)]))];
 const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="secondlook-three-call-results.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function StrategyLab({replay}:{replay:(index:number)=>void}){
 const [all,setAll]=useState(false);const [main,base]=results;
 return <div className="lab"><section className="decision"><div className="terrainprint"/><div className="decisionbody"><div className="cap"><FlaskConical size={15}/> STRATEGY COMPARISON</div><h2>The three-call test</h2><p>Four strategies face the same eight villages, hidden field outcomes and three-call budget in each of 20 authored drills.</p><button className="heroaction" onClick={download}><Download size={15}/> Download results</button></div></section>
 <section className="panel"><header className="panelhead"><h2>Urgent villages reached</h2><span className="quiet">20 simulated drills</span></header><div className="ladder">{results.map(r=><div key={r.p}><div className="metrichead"><b>{r.p}</b><span>{r.found} / {r.total}</span></div><div className="bar"><i style={{width:100*r.found/r.total+"%"}}/></div><small>At least one reached in {r.hit}/{r.positive} drills with urgent need. Mean first-contact index {r.first.toFixed(2)}.</small></div>)}</div><div className="explainlab"><Info size={17}/><p>SecondLook reached {main.found-base.found} more urgent villages than overdue-first on this deck. These scripted results have no field validation.</p></div></section>
 <details className="method"><summary>Rules, sources and scoring</summary><p>Known assistance requests are handled separately in the reporting desk. These drills begin with unknown outcomes. A local road lead takes priority, followed by new rain after the last field check on exposed terrain, other rain changes, then overdue calls. Station silence only adds a tie-breaking bonus with physical evidence. Maintenance and missing readings add no bonus.</p><p>The local exercise uses a 25 mm/h rain trigger, an 18° nearby terrain threshold and a smaller modifier for 180 mm of antecedent rain. These are prototype assumptions. The three-day rainfall comes from IMD’s 0.25° daily grid. The district’s historical data has no ten-minute village observations.</p><p>All policies get the same channel recommendation, three-minute attempt duration, retry cooldown and field answers. Only direct contact with an urgent village counts. First-contact index is 1–3, or 4 when no urgent village is reached. Empty-incident drills are excluded from the mean.</p><p><a href="https://imdpune.gov.in/cmpg/Griddata/Rainfall_25_NetCDF.html" target="_blank" rel="noreferrer">IMD daily rainfall</a> · <a href="https://www.mdpi.com/2073-4441/11/10/2113" target="_blank" rel="noreferrer">Idukki rainfall research</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Terrain sources</a></p></details>
 <section className="panel"><header className="panelhead"><h2>Case-by-case results</h2><button className="textbtn" onClick={()=>setAll(!all)}>{all?"Show first five":"Show all 20"}</button></header><div className="scrolltable"><table><thead><tr><th>Exercise</th><th>Urgent</th><th>Overdue first</th><th>SecondLook</th><th/></tr></thead><tbody>{main.rows.slice(0,all?20:5).map((r,i)=><tr key={i}><td>{r.c.title}</td><td>{r.total}</td><td>{base.rows[i].found}</td><td>{r.found}</td><td><button className="textbtn" onClick={()=>replay(i)}>Open drill</button></td></tr>)}</tbody></table></div></section></div>;
}
