'use client'
import React, { useMemo, useState } from "react";
import { clamp01 } from "@/lib/utils";

type Purpose = "own_occupy" | "invest";
interface Profile { purpose:Purpose; budgetMax:number; minBeds:number; suburbs:string[]; targetYield?:number; targetGrowth?:number; weights:{fin:number;life:number;attr:number;growth:number;quiet:number}; mustHaves:{propertyTypes:("house"|"unit"|"townhouse")[]; carSpaceMin:number}; }
interface Listing { id:string; portal:"domain"|"rea"|"mock"; url:string; address:string; suburb:string; price:number; beds:number; baths:number; cars:number; type:"house"|"unit"|"townhouse"; landSize?:number; internalArea?:number; lat?:number; lon?:number; travelMinsToPOI?:number; bodyCorpPerYear?:number; rentEstimatePerWeek?:number; trafficParkingRisk?:number; riskNotes?:string[]; }
interface ScoredListing { listing:Listing; score:number; reasons:string[]; }

function travelPenalty(actualMins:number|undefined,targetMins:number){ if(actualMins==null) return 0.5; if(actualMins<=targetMins) return 1; const t=1-clamp01((actualMins-targetMins)/targetMins); return clamp01(t); }
function softBudgetHeadroom(price:number,budgetMax:number){ if(price<=budgetMax) return 1; const over=price/budgetMax-1; return clamp01(1-over*4); }
function yieldScore(weeklyRent:number|undefined,price:number,targetYield:number|undefined){ if(!weeklyRent||!targetYield) return 0.5; const gross=(weeklyRent*52)/price; if(gross>=targetYield) return 1; const gap=targetYield-gross; return clamp01(1-(gap/0.02)); }
function attrAreaScore(internalArea?:number,landSize?:number){ const ia=internalArea?clamp01((internalArea-90)/(150-90)):0.5; const land=landSize?clamp01((landSize-300)/(500-300)):0.5; return Math.max(ia,land); }
const SUBURB_GROWTH_TABLE:Record<string,{house:number;unit:number}>={ sandringham:{house:0.038,unit:0.032}, hampton:{house:0.040,unit:0.033} };
function projectedCAGR(suburb:string,type:Listing["type"]){ const row=SUBURB_GROWTH_TABLE[suburb.toLowerCase()]; if(!row) return 0.03; return type==="unit"?row.unit:row.house; }

const MOCK:Listing[]=[
  {id:"1",portal:"mock",url:"#",address:"88 Sandringham Rd",suburb:"Sandringham",price:1650000,beds:3,baths:2,cars:2,type:"house",landSize:460,internalArea:155,lat:-37.9529,lon:145.0157,rentEstimatePerWeek:900},
  {id:"2",portal:"mock",url:"#",address:"12 Bay Rd",suburb:"Sandringham",price:1280000,beds:2,baths:1,cars:1,type:"unit",internalArea:85,lat:-37.9506,lon:145.0130,bodyCorpPerYear:3400,rentEstimatePerWeek:700},
  {id:"3",portal:"mock",url:"#",address:"4 Crisp St",suburb:"Hampton",price:1780000,beds:3,baths:2,cars:1,type:"townhouse",internalArea:140,lat:-37.9339,lon:145.0055,rentEstimatePerWeek:980},
];

export default function Page(){
  const [profile,setProfile]=useState<Profile>({ purpose:"own_occupy",budgetMax:1600000,minBeds:3,suburbs:["Sandringham","Hampton"],targetYield:0.045,targetGrowth:0.035,weights:{fin:0.33,life:0.27,attr:0.22,growth:0.10,quiet:0.08},mustHaves:{propertyTypes:["house","townhouse","unit"],carSpaceMin:1} });
  const [listings,setListings]=useState<Listing[]>(MOCK);
  const [saved,setSaved]=useState<Record<string,boolean>>({}); const [hidden,setHidden]=useState<Record<string,boolean>>({});
  const [poiOrigin,setPoiOrigin]=useState<string>("-37.8183,144.9671"); const [travelMode,setTravelMode]=useState<"driving"|"transit"|"walking">("driving");
  const scored = useMemo(()=> listings.map(L=>scoreListing(profile,L)).sort((a,b)=>b.score-a.score),[listings,profile]);

  async function computeTravelTimes(items:Listing[]=listings){ const updated:Listing[]=[]; for(const L of items){ if(L.lat==null||L.lon==null){updated.push(L); continue;} try{ const q=new URLSearchParams({origin:poiOrigin,destination:`${L.lat},${L.lon}`,mode:travelMode}); const res=await fetch(`/api/distance?${q.toString()}`); const json=await res.json(); updated.push({...L,travelMinsToPOI:json.minutes??L.travelMinsToPOI}); }catch{ updated.push({...L,travelMinsToPOI:L.travelMinsToPOI??25}); } } setListings(updated); }
  async function computeTrafficRisk(items:Listing[]=listings){ const updated:Listing[]=[]; for(const L of items){ if(L.lat==null||L.lon==null){updated.push(L); continue;} try{ const q=new URLSearchParams({lat:String(L.lat),lon:String(L.lon),suburb:L.suburb}); const res=await fetch(`/api/risk?${q.toString()}`); const json=await res.json(); updated.push({...L,trafficParkingRisk:json.risk,riskNotes:json.notes}); }catch{ updated.push({...L,trafficParkingRisk:L.trafficParkingRisk??0.35,riskNotes:L.riskNotes??["Heuristic default"]}); } } setListings(updated); }

  function update<K extends keyof Profile>(key:K,val:Profile[K]){ setProfile(p=>({...p,[key]:val})); }

  return (<div className="min-h-screen">
    <header className="border-b bg-white">
      <div className="container py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-brand-navy text-white grid place-items-center text-lg">H</div>
          <div>
            <div className="text-xl font-bold">HotLot <span className="text-brand-teal">• Buy Smarter</span></div>
            <div className="text-sm text-slate-600">Tell us your property dream and we'll fast track it.</div>
          </div>
        </div>
        <a className="btn btn-primary" href="https://tally.so/r/m6oVgq" target="_blank">Share shortlists</a>
      </div>
    </header>

    <main className="container py-6 space-y-6">
      <div className="card p-5">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="space-y-3">
            <h2>Buyer Strategy Profile</h2>
            <label className="label">Purpose</label>
            <div className="flex gap-2">
              <button className={"btn "+(profile.purpose==="own_occupy"?"btn-primary":"btn-outline")} onClick={()=>update("purpose","own_occupy")}>Own-Occupy</button>
              <button className={"btn "+(profile.purpose==="invest"?"btn-primary":"btn-outline")} onClick={()=>update("purpose","invest")}>Invest</button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Budget max ($)</label><input className="input" type="number" value={profile.budgetMax} onChange={e=>update("budgetMax",Number(e.target.value))}/></div>
              <div><label className="label">Min beds</label><input className="input" type="number" value={profile.minBeds} onChange={e=>update("minBeds",Number(e.target.value))}/></div>
            </div>

            {profile.purpose==="invest" && (<div><label className="label">Target gross yield (%)</label><input className="input" type="number" step="0.1" value={(profile.targetYield??0.045)*100} onChange={e=>update("targetYield",Number(e.target.value)/100)}/></div>)}
            <div><label className="label">Target 5-year capital growth (%)</label><input className="input" type="number" step="0.1" value={(profile.targetGrowth??0.035)*100} onChange={e=>update("targetGrowth",Number(e.target.value)/100)}/></div>

            <div><label className="label">Preferred suburbs (comma-separated)</label><input className="input" value={profile.suburbs.join(", ")} onChange={(e)=>update("suburbs",e.target.value.split(",").map(s=>s.trim()).filter(Boolean))}/></div>

            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Commute origin (lat,lon or address)</label><input className="input" value={poiOrigin} onChange={(e)=>setPoiOrigin(e.target.value)}/></div>
              <div><label className="label">Travel mode</label><select className="input" value={travelMode} onChange={(e)=>setTravelMode(e.target.value as any)}><option value="driving">Driving</option><option value="transit">Transit</option><option value="walking">Walking</option></select></div>
            </div>

            <div><label className="label">Weights (Fin/Life/Attr/Growth/Quiet)</label>
              <div className="grid grid-cols-5 gap-2">
                <input className="input" type="number" step="0.01" value={profile.weights.fin} onChange={e=>update("weights",{...profile.weights,fin:Number(e.target.value)})}/>
                <input className="input" type="number" step="0.01" value={profile.weights.life} onChange={e=>update("weights",{...profile.weights,life:Number(e.target.value)})}/>
                <input className="input" type="number" step="0.01" value={profile.weights.attr} onChange={e=>update("weights",{...profile.weights,attr:Number(e.target.value)})}/>
                <input className="input" type="number" step="0.01" value={profile.weights.growth} onChange={e=>update("weights",{...profile.weights,growth:Number(e.target.value)})}/>
                <input className="input" type="number" step="0.01" value={profile.weights.quiet} onChange={e=>update("weights",{...profile.weights,quiet:Number(e.target.value)})}/>
              </div>
              <div className="text-xs text-slate-500 mt-1">Should roughly sum to 1.0</div>
            </div>

            <div className="flex gap-2 pt-2">
              <button className="btn btn-primary" onClick={()=>{computeTravelTimes(); computeTrafficRisk();}}>Search Listings</button>
              <button className="btn btn-outline" onClick={()=>computeTravelTimes()}>Update travel times</button>
              <button className="btn btn-outline" onClick={()=>computeTrafficRisk()}>Update traffic risk</button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2>Matches</h2>
              <div className="text-sm text-slate-500">Scored on Budget • Commute • Space • Growth • Quiet</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {scored.filter(s=>!hidden[s.listing.id]).map(({listing,score,reasons})=> (
                <div key={listing.id} className="card p-4 hover:shadow-md transition">
                  <div className="flex items-start justify-between">
                    <div className="font-semibold">{listing.address}, {listing.suburb}</div>
                    <button className="btn btn-outline" onClick={()=>setSaved(s=>({...s,[listing.id]:!s[listing.id]}))}>{saved[listing.id]?"⭐ Saved":"☆ Save"}</button>
                  </div>
                  <div className="mt-1 text-sm text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="badge">💲 {new Intl.NumberFormat().format(listing.price)}</span>
                    <span>🛏️ {listing.beds} · 🛁 {listing.baths} · 🚗 {listing.cars}</span>
                    <span className="ml-auto text-slate-700 font-semibold">{score}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="badge">📈 Growth 5y: {(projectedCAGR(listing.suburb, listing.type)*100).toFixed(1)}%</span>
                    {typeof listing.trafficParkingRisk==='number' && (
                      <span className={"badge "+(listing.trafficParkingRisk>0.66?"border-red-300 bg-red-50 text-red-700":listing.trafficParkingRisk>0.33?"border-slate-300 bg-slate-100":"")}>
                        🔇 Traffic/Parking: {listing.trafficParkingRisk>0.66?"High":listing.trafficParkingRisk>0.33?"Med":"Low"}
                      </span>
                    )}
                    <span className="badge">🕒 Commute: {listing.travelMinsToPOI!=null?`${listing.travelMinsToPOI} min`:"N/A"}</span>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-slate-800">Why this score?</summary>
                    <ul className="mt-2 list-disc pl-5 text-sm text-slate-700">{reasons.map((r,i)=><li key={i}>{r}</li>)}</ul>
                  </details>
                  <div className="mt-3 flex gap-2">
                    <a className="btn btn-primary" href={listing.url} target="_blank">View listing</a>
                    <button className="btn btn-outline" onClick={()=>setHidden(h=>({...h,[listing.id]:true}))}>Hide</button>
                  </div>
                </div>
              ))}
            </div>
            {scored.length===0 && (<div className="card p-8 text-center text-slate-500">No results yet. Try widening your suburbs or budget.</div>)}
            <div className="text-xs text-slate-500 pt-1">Demo data • Scores are guidance only.</div>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 container">
        <div className="card p-4"><b>1) Set your profile</b><div className="text-sm text-slate-600 mt-1">Budget, commute, growth & must-haves</div></div>
        <div className="card p-4"><b>2) Search listings</b><div className="text-sm text-slate-600 mt-1">We score Budget • Commute • Space • Growth • Quiet</div></div>
        <div className="card p-4"><b>3) Save favourites</b><div className="text-sm text-slate-600 mt-1">Share your shortlist with one click</div></div>
      </div>

      <footer className="container py-6 text-center text-xs text-slate-500">Sources: local commute estimator • growth heuristic • traffic/parking rules (Bayside)</footer>
    </main>
  </div>);
}

function scoreListing(profile:Profile, L:Listing):ScoredListing{
  const reasons:string[]=[];
  const gate=(L.price<=profile.budgetMax)&&(L.beds>=profile.minBeds)&&profile.mustHaves.propertyTypes.includes(L.type)&&(L.cars>=profile.mustHaves.carSpaceMin)&&(profile.suburbs.length===0||profile.suburbs.map(s=>s.toLowerCase()).includes(L.suburb.toLowerCase()));
  if(!gate) return { listing:L, score:0, reasons:["Failed must-haves"] };
  if (L.price<=profile.budgetMax) reasons.push("Within budget");
  if (L.beds>=profile.minBeds) reasons.push(`≥ ${profile.minBeds} beds`);
  if (L.cars>=profile.mustHaves.carSpaceMin) reasons.push(`≥ ${profile.mustHaves.carSpaceMin} car space(s)`);
  const finBudget=softBudgetHeadroom(L.price,profile.budgetMax);
  const finYield=profile.purpose==="invest"?yieldScore(L.rentEstimatePerWeek,L.price,profile.targetYield):0.5;
  const outPenalty=L.bodyCorpPerYear?clamp01(1-(L.bodyCorpPerYear/5000)):0.8;
  const finSub=clamp01(0.5*finBudget+0.35*finYield+0.15*outPenalty);
  const lifeSub=travelPenalty(L.travelMinsToPOI,30);
  const attrSub=attrAreaScore(L.internalArea,L.landSize);
  const proj=projectedCAGR(L.suburb,L.type), target=profile.targetGrowth??0.03;
  const growthSub=proj>=target?1:clamp01(1-(target-proj)/0.02);
  const quietSub=clamp01(1-(L.trafficParkingRisk??0.5));
  const composite=profile.weights.fin*finSub+profile.weights.life*lifeSub+profile.weights.attr*attrSub+profile.weights.growth*growthSub+profile.weights.quiet*quietSub;
  const score=Math.round(100*clamp01(composite));
  if(finBudget>=0.95) reasons.push("Strong budget fit");
  if(finYield>=0.95&&profile.purpose==="invest") reasons.push("Meets target yield");
  if(lifeSub>=0.95) reasons.push("Great travel time");
  if(attrSub>=0.8) reasons.push("Spacious relative to target");
  if(growthSub>=0.95) reasons.push("Meets growth target");
  if(quietSub>=0.9) reasons.push("Quiet street profile");
  return { listing:L, score, reasons };
}
