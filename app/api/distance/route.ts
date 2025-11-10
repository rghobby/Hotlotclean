import { NextRequest, NextResponse } from "next/server";
export async function GET(req: NextRequest){
  try{
    const { searchParams } = new URL(req.url);
    const origin = (searchParams.get("origin")||"").trim();
    const destination = (searchParams.get("destination")||"").trim();
    const mode = (searchParams.get("mode")||"driving") as "driving"|"walking"|"transit";
    if(!destination) return NextResponse.json({ error:"Missing destination" }, { status:400 });
    const o = parseLatLon(origin) ?? { lat:-37.8183, lon:144.9671 };
    const d = parseLatLon(destination); if(!d) return NextResponse.json({ error:"Bad destination coords" }, { status:400 });
    const km = haversineKm(o.lat,o.lon,d.lat,d.lon);
    let speedKmh=25; if(mode==="driving"){ if(km<5)speedKmh=18; else if(km<15)speedKmh=24; else speedKmh=32; speedKmh*=0.9;}
    else if(mode==="transit"){ speedKmh=16; } else if(mode==="walking"){ speedKmh=4.7; }
    let minutes = (km/Math.max(speedKmh,1))*60; if(mode==="driving") minutes += min(6, 2+km*0.2); if(mode==="transit") minutes += 4;
    minutes = Math.max(2, Math.min(180, minutes)); return NextResponse.json({ minutes: Math.round(minutes), method:"local-estimator", km: Math.round(km*10)/10 });
  }catch{ return NextResponse.json({ error:"Estimator failed" }, { status:500 }); }
}
function parseLatLon(s:string){ const p=s.split(',').map(x=>x.trim()); if(p.length!==2)return null; const a=Number(p[0]),b=Number(p[1]); return (isFinite(a)&&isFinite(b))?{lat:a,lon:b}:null; }
function haversineKm(a:number,b:number,c:number,d:number){ const R=6371, dLat=toRad(c-a), dLon=toRad(d-b); const A=Math.sin(dLat/2)**2+Math.cos(toRad(a))*Math.cos(toRad(c))*Math.sin(dLon/2)**2; return 2*R*Math.atan2(Math.sqrt(A),Math.sqrt(1-A)); }
function toRad(x:number){ return x*Math.PI/180 } function min(a:number,b:number){ return a<b?a:b }
