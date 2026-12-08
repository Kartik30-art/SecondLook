"use client";
import {useEffect,useRef,useState} from "react";
import {Layers, LocateFixed, Maximize2, Minimize2, MapPinned, Plus, Minus, PersonStanding, ExternalLink, X} from "lucide-react";
import {places,street,type Place} from "../lib/desk";

declare global{interface Window{L?:any}}
type Layer="Relief"|"Satellite"|"Roads";
const bounds=[[9.2756221768,76.46484375],[10.3149192858,77.6953125]];
const attribution='Relief: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Mapzen / SRTM</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';
let leaflet:Promise<any>|undefined;
function library(){if(window.L)return Promise.resolve(window.L);return leaflet??=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="/vendor/leaflet/leaflet.min.js";s.onload=()=>resolve(window.L);s.onerror=()=>{leaflet=undefined;reject(new Error("Map unavailable"));};document.head.appendChild(s);});}
function fit(m:any){const narrow=m.getSize().x<470;m.fitBounds(places.map(p=>[p.lat,p.lng]),{paddingTopLeft:narrow?[19,48]:[55,50],paddingBottomRight:narrow?[67,40]:[80,42],maxZoom:12,animate:false});}
export function DistrictMap({rows,onChoose,exercise=false,selected}:{rows:Place[];onChoose:(s:string)=>void;exercise?:boolean;selected?:string}){
 const host=useRef<HTMLDivElement>(null),map=useRef<any>(null),takingPoint=useRef(false),choose=useRef(onChoose);
 const [ready,setReady]=useState(false),[layer,setLayer]=useState<Layer>("Relief"),[large,setLarge]=useState(false),[picker,setPicker]=useState(false),[point,setPoint]=useState<[number,number]|null>(null),[fault,setFault]=useState("");
 choose.current=onChoose;takingPoint.current=picker;
 useEffect(()=>{let cancelled=false;let observer:ResizeObserver|undefined;library().then(L=>{if(cancelled||!host.current)return;
 const m=L.map(host.current,{zoomControl:false,scrollWheelZoom:false,zoomSnap:.125,zoomDelta:.75,minZoom:8,maxZoom:18});map.current=m;m.attributionControl.setPrefix(false);
 m.createPane("relief");m.getPane("relief").style.zIndex="190";L.imageOverlay("/idukki.webp",bounds,{pane:"relief",attribution}).addTo(m);L.control.scale({imperial:false,position:"bottomleft",maxWidth:85}).addTo(m);fit(m);
 m.on("click",(e:any)=>{if(takingPoint.current)setPoint([e.latlng.lat,e.latlng.lng]);});
 observer=new ResizeObserver(()=>m.invalidateSize());observer.observe(host.current);setReady(true);}).catch(()=>setFault("Map could not load. Open the village register to continue."));return()=>{cancelled=true;observer?.disconnect();map.current?.remove();map.current=null;};},[]);
 useEffect(()=>{if(!ready||!map.current)return;const m=map.current,L=window.L;setFault("");if(layer==="Relief"){m.setMinZoom(9);m.setMaxZoom(13);m.setMaxBounds(bounds);return;}m.setMaxBounds(null);m.setMinZoom(4);m.setMaxZoom(18);let loaded=false,active=true;
 const tiles=L.tileLayer(layer==="Roads"?"https://tile.openstreetmap.org/{z}/{x}/{y}.png":"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:18,attribution:layer==="Roads"?'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>':"Imagery © Esri, Maxar, Earthstar Geographics"});tiles.on("tileerror",()=>{if(active&&!loaded)setFault("Online tiles unavailable. Showing district relief.");});tiles.on("tileload",()=>{loaded=true;if(active)setFault("");});tiles.addTo(m);return()=>{active=false;m.removeLayer(tiles);};},[ready,layer]);
 useEffect(()=>{if(!ready||!map.current)return;const L=window.L,m=map.current,g=L.layerGroup().addTo(m);for(const p of rows){const pin=document.createElement("span");pin.className="pin "+p.status+(selected===p.id?" chosenpin":"");const dot=document.createElement("i");dot.textContent=p.status==="help"?"!":p.status==="clear"?"✓":"•";const name=document.createElement("b");name.textContent=p.name;pin.appendChild(dot);pin.appendChild(name);
 L.marker([p.lat,p.lng],{title:p.name,alt:p.name,icon:L.divIcon({className:"marker",html:pin,iconSize:[19,19],iconAnchor:[9,9]})}).addTo(g).on("click",()=>{if(takingPoint.current)setPoint([p.lat,p.lng]);else choose.current(p.id);});}
 return()=>{m.removeLayer(g);};},[rows,ready,selected]);
 useEffect(()=>{if(!large)return;const fn=(e:KeyboardEvent)=>{if(e.key==="Escape")setLarge(false);};window.addEventListener("keydown",fn);return()=>window.removeEventListener("keydown",fn);},[large]);
 return <section className={"panel mapcard"+(large?" expanded":"")}><header className="panelhead"><h2><MapPinned/>{exercise?"Operations map":"District map"}</h2><button className="square" title={large?"Exit expanded map":"Expand map"} onClick={()=>setLarge(!large)}>{large?<Minimize2/>:<Maximize2/>}</button></header>
 <div className={"mapstage "+(layer==="Satellite"?"sat ":"")+(picker?"pick":"")}><div className="maphost" ref={host} aria-label="Interactive district map"/><div className="layerbar"><Layers size={14}/>{(["Relief","Satellite","Roads"] as Layer[]).map(l=><button key={l} aria-pressed={layer===l} onClick={()=>setLayer(l)}>{l}</button>)}</div>
 <div className="mapnav"><button title="Zoom in" onClick={()=>map.current?.zoomIn()}><Plus/></button><button title="Zoom out" onClick={()=>map.current?.zoomOut()}><Minus/></button><button title="Fit all locations" onClick={()=>map.current&&fit(map.current)}><LocateFixed/></button></div>
 <button className="pano" aria-pressed={picker} onClick={()=>{setPicker(!picker);setPoint(null);}}><PersonStanding/>Street View</button>
 {picker&&<div className="mapnotice">{point?<a target="_blank" rel="noreferrer" href={street(...point)}>Open Google Street View <ExternalLink size={13}/></a>:"Tap a road or village to look for a panorama."}<button title="Close Street View picker" onClick={()=>{setPicker(false);setPoint(null);}}><X size={14}/></button></div>}{fault&&<div className="tilefault">{fault}</div>}</div>
 <footer className="maplegend">{exercise&&<span><i className="dot unknown"/>Verify again</span>}<span><i className="dot help"/>Assistance</span><span><i className="dot due"/>Awaiting contact</span><span><i className="dot clear"/>{exercise?"Latest check":"Checked in"}</span></footer></section>;
}
