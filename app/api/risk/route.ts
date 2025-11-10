import { NextRequest, NextResponse } from "next/server";
function clamp01(x:number){ return Math.max(0, Math.min(1, x)); }
const BAYSIDE = new Set(["Sandringham","Hampton","Hampton East","Brighton","Brighton East","Beaumaris","Black Rock","Highett","Cheltenham"]);
export async function GET(req: NextRequest){
  try{
    const { searchParams } = new URL(req.url);
    const lat = Number(searchParams.get("lat")); const lon = Number(searchParams.get("lon"));
    const suburb = (searchParams.get("suburb")||"").trim();
    if(!isFinite(lat)||!isFinite(lon)) return NextResponse.json({ error:"Bad coords" }, { status:400 });
    let risk=0.4; const notes:string[]=[];
    const distArterial=90, aadt=32000, interDist=70, ptVehPerHr=10;
    if (distArterial<=50){ risk+=0.35; notes.push("Fronts or near arterial (≤50m)"); }
    else if(distArterial<=120){ risk+=0.20; notes.push("Close to arterial (≤120m)"); }
    else if(distArterial<=200){ risk+=0.08; notes.push("Within 200m of arterial"); }
    if (aadt>=40000){ risk+=0.20; notes.push("High traffic volume (AADT ≥40k)"); }
    else if (aadt>=20000){ risk+=0.10; notes.push("Moderate traffic (20k–40k)"); }
    if (interDist<=50){ risk+=0.10; notes.push("Near signalised intersection (≤50m)"); }
    if (ptVehPerHr>=20){ risk+=0.08; notes.push("High-frequency PT corridor"); }
    else if (ptVehPerHr>=12){ risk+=0.04; notes.push("Moderate PT corridor"); }
    if (BAYSIDE.has(suburb)){ const distBeach=300, distStation=250, nearRetail=true, distSchool=180, permitZone=true;
      if (distBeach<=400){ risk+=0.10; notes.push("Near foreshore (parking churn)"); }
      if (distStation<=300){ risk+=0.10; notes.push("Near railway station (commuter parking)"); }
      if (nearRetail){ risk+=0.06; notes.push("Adjacent to retail strip (turnover)"); }
      if (distSchool<=250){ risk+=0.12; notes.push("Near school (pickup/dropoff peaks)"); }
      if (permitZone){ risk+=0.06; notes.push("Resident permit area nearby"); }
    }
    risk=clamp01(risk); notes.unshift("Bayside rules applied: "+String(BAYSIDE.has(suburb)));
    return NextResponse.json({ risk, notes });
  }catch{ return NextResponse.json({ error:"Risk service failed" }, { status:500 }); }
}
