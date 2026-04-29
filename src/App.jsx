import { useState, useMemo, useCallback, useRef } from "react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

const FUNDS = {
  baoToan:{name:"Bảo Toàn",hi:5.5,lo:3.0,tag:"Thận trọng"},
  tichLuy:{name:"Tích Lũy",hi:6.0,lo:3.9,tag:"TĐ thận trọng"},
  onDinh:{name:"Ổn Định",hi:6.8,lo:3.3,tag:"Cân bằng"},
  canBang:{name:"Cân Bằng",hi:7.6,lo:2.4,tag:"TĐ mạo hiểm"},
  phatTrien:{name:"Phát Triển",hi:8.0,lo:1.8,tag:"TĐ mạo hiểm"},
  tangTruong:{name:"Tăng Trưởng",hi:9.0,lo:1.3,tag:"Mạo hiểm"},
  hungThinh:{name:"Hưng Thịnh",hi:7.6,lo:3.0,tag:"Tự điều chỉnh"},
};
const IF=[.30,.20,.10,.10,.10],TF=[.75,.75,.50,.20,.10];
const aF=y=>Math.min(47+(y-1)*2,70);
const rR=age=>{const t={44:.256,45:.262,46:.261,47:.258,48:.248,49:.258,50:.267,51:.275,52:.283,53:.289,54:.293,55:.295,56:.292,57:.286,58:.273,59:.255,60:.231,61:.199,62:.157,63:.105,64:.09,65:.08,66:.075,67:.072,68:.07,69:.068,70:.065,71:.063,72:.06,73:.058,74:.055,75:.05};return t[age]||t[Math.min(75,Math.max(44,age))]||.25;};

function calc({age,sa,bp,py,ep,fa,years=20}){
  const wH=Object.entries(fa).reduce((s,[k,p])=>s+(FUNDS[k]?.hi||0)*p/100,0);
  const wL=Object.entries(fa).reduce((s,[k,p])=>s+(FUNDS[k]?.lo||0)*p/100,0);
  let gbH=0,gbL=0,geH=0,geL=0,gta=0,tpp=0;const rows=[];
  for(let y=1;y<=years;y++){
    const ca=age+y,paying=y<=py,yBp=paying?bp:0,yEp=paying?ep:0,yTp=yBp+yEp;tpp+=yTp;
    const ifr=y<=5?IF[y-1]:0,bif=yBp*ifr,eif=yEp*(y<=1?.015:0),bi=yBp-bif,ei=yEp-eif,ti=bi+ei;
    const af=aF(y)*12,rf=rR(ca)*12*(sa/1000),rfL=rf*1.002;
    gta=(gta+bif)*1.035;
    gbH=Math.max(0,(gbH+bi)*(1+wH/100)-rf-af);gbL=Math.max(0,(gbL+bi)*(1+wL/100)-rfL-af);
    geH=(geH+ei)*(1+wH/100);geL=(geL+ei)*(1+wL/100);
    let wdH=0,wdL=0;
    if(y>=11&&y<=19){wdH=50000;wdL=gbL>0?Math.min(50000,gbL):0;gbH=Math.max(0,gbH-wdH);gbL=Math.max(0,gbL-wdL);}
    let taE=0;if(y>=11&&y<=15)taE=gta*.5;else if(y>=16&&y<20)taE=gta*.75;
    if(y===20){geH+=gta;geL+=gta;}
    const gH=gbH+geH,gL=gbL+geL,tfr=y<=5?TF[y-1]:0,tf=bp*tfr;
    let hlH=Math.max(0,gH-tf+(y>=11?taE:0)),hlL=Math.max(0,gL-tf+(y>=11?taE:0));
    if(y===20){hlH=gH;hlL=gL;}
    rows.push({y,ca,yBp,yEp,yTp,tpp,bif,eif,bi,ei,ti,af,rf,rfL,gta,taE,gbH,gbL,geH,geL,gH,gL,wdH,wdL,hlH,hlL,dbH:Math.max(sa,gH),dbL:Math.max(sa,gL),tf,lapsed:gbL<=0&&y>py,wH,wL});
  }return rows;
}

const fm=v=>v==null||isNaN(v)?"-":Math.round(v).toLocaleString("vi-VN");

// ── PDF Export ──
async function doPDF(ref,params){
  const el=ref.current;if(!el)return;
  el.querySelectorAll(".pdf-section").forEach(s=>s.style.display="block");
  await new Promise(r=>setTimeout(r,200));
  const canvas=await html2canvas(el,{scale:1.5,useCORS:true,backgroundColor:"#ffffff",logging:false,windowWidth:1200});
  const pdf=new jsPDF("l","mm","a4");
  const pW=pdf.internal.pageSize.getWidth(),pH=pdf.internal.pageSize.getHeight(),m=8;
  const uW=pW-m*2,uH=pH-m*2,ratio=uW/canvas.width;
  const totalH=canvas.height*ratio;let yOff=0,pg=0;
  while(yOff<totalH){
    if(pg>0)pdf.addPage();
    const srcY=yOff/ratio,srcH=Math.min(uH/ratio,canvas.height-srcY);
    const tmp=document.createElement("canvas");tmp.width=canvas.width;tmp.height=Math.ceil(srcH);
    tmp.getContext("2d").drawImage(canvas,0,srcY,canvas.width,srcH,0,0,canvas.width,srcH);
    pdf.addImage(tmp.toDataURL("image/jpeg",.92),"JPEG",m,m,uW,srcH*ratio);
    pdf.setFontSize(7);pdf.setTextColor(150);
    pdf.text(`Xanh Phú Quý — Trang ${pg+1}`,pW/2,pH-3,{align:"center"});
    yOff+=uH;pg++;
  }
  pdf.save(`XPQ_${params.age}t_${new Date().toISOString().slice(0,10)}.pdf`);
  el.querySelectorAll(".pdf-section").forEach(s=>s.style.display="");
}

// ── Components ──
function Inp({label,value,set,min,max,step,suffix,note}){
  return(<div className="input-field"><label>{label}</label>
    <div className="input-wrap"><input type="number" value={value} onChange={e=>set(Number(e.target.value))} min={min} max={max} step={step}/>{suffix&&<span className="suffix">{suffix}</span>}</div>
    {note&&<span className="note">{note}</span>}</div>);
}

function Cards({d,sa,py}){if(!d?.length)return null;const L=d[d.length-1];
  const items=[
    {l:`Tổng phí đóng (${py}N)`,v:fm(L.tpp),u:"nghìn VNĐ",c:"green"},
    {l:"TK HĐ Năm 20 (Cao)",v:fm(L.gH),u:"nghìn VNĐ",c:"blue"},
    {l:"TK HĐ Năm 20 (Thấp)",v:L.lapsed?"Mất HL":fm(L.gL),u:L.lapsed?"":"nghìn VNĐ",c:"amber"},
    {l:"QL Tử vong/TTTBVV",v:fm(sa),u:"nghìn VNĐ",c:"teal"},
    {l:"TK Tri Ân (Năm 20)",v:fm(L.gta),u:"nghìn VNĐ",c:"purple"},
    {l:"Tỷ suất BQ",v:`${L.wH.toFixed(1)}% / ${L.wL.toFixed(1)}%`,u:"Cao / Thấp",c:"dark"},
  ];
  return(<div className="summary-grid">{items.map((it,i)=>(<div key={i} className={`summary-card ${it.c}`}><div className="card-label">{it.l}</div><div className="card-value">{it.v}</div><div className="card-unit">{it.u}</div></div>))}</div>);
}

function FeeT({d,title}){return(
  <div className="table-wrap"><div className="table-title">{title||"Minh họa các khoản phí"}<span className="unit">ĐV: 1.000 VNĐ</span></div>
  <div className="table-scroll"><table><thead><tr><th>Năm/Tuổi</th><th>Phí CB</th><th>Phí ĐT</th><th>Tổng</th><th>Cộng dồn</th><th>PBĐ CB</th><th>PBĐ ĐT</th><th>ĐT CB</th><th>ĐT ĐT</th><th>Phí QL</th><th>RR Cao</th><th>RR Thấp</th></tr></thead>
  <tbody>{d.map(r=><tr key={r.y}><td className="sticky-col">{r.y}/{r.ca}</td><td>{r.yBp>0?fm(r.yBp):""}</td><td>{r.yEp>0?fm(r.yEp):""}</td><td>{r.yTp>0?fm(r.yTp):""}</td><td>{fm(r.tpp)}</td><td>{r.bif>0?fm(r.bif):""}</td><td>{r.eif>0?fm(r.eif):""}</td><td>{r.bi>0?fm(r.bi):""}</td><td>{r.ei>0?fm(r.ei):""}</td><td>{fm(r.af)}</td><td>{fm(r.rf)}</td><td>{fm(r.rfL)}</td></tr>)}</tbody></table></div></div>
);}

function BenT({d,hi,title}){const lb=hi?"CAO":"THẤP",rt=hi?d[0]?.wH:d[0]?.wL;return(
  <div className="table-wrap"><div className="table-title">{title||`QL BH — Tỷ suất ${lb} (${rt?.toFixed(1)}%)`}<span className="unit">ĐV: 1.000 VNĐ</span></div>
  <div className="table-scroll"><table><thead><tr><th>Năm/Tuổi</th><th>Phí BH</th><th>Đầu tư</th><th>TK Tri Ân</th><th>Phí RR</th><th>Phí QL</th><th>Rút TK</th><th>TK CB</th><th>TK ĐT</th><th>TK HĐ</th><th>GTHL</th><th>QL Tử vong</th></tr></thead>
  <tbody>{d.map(r=>{const l=!hi&&r.lapsed;return(<tr key={r.y} className={l?"lapsed":""}><td className="sticky-col">{r.y}/{r.ca}</td><td>{r.yTp>0?fm(r.yTp):""}</td><td>{r.ti>0?fm(r.ti):""}</td><td>{fm(r.gta)}</td><td>{fm(hi?r.rf:r.rfL)}</td><td>{fm(r.af)}</td><td>{(hi?r.wdH:r.wdL)>0?fm(hi?r.wdH:r.wdL):""}</td><td>{l?"Mất HL":fm(hi?r.gbH:r.gbL)}</td><td>{l?"":fm(hi?r.geH:r.geL)}</td><td>{l?"Mất HL":fm(hi?r.gH:r.gL)}</td><td>{l?"Mất HL":fm(hi?r.hlH:r.hlL)}</td><td>{l?"":fm(hi?r.dbH:r.dbL)}</td></tr>);})}</tbody></table></div></div>
);}

function FDet({fk,pct,d,hi}){const fd=FUNDS[fk];if(!fd||pct<=0)return null;const r=pct/100;return(
  <div className="table-wrap"><div className="table-title">Quỹ {fd.name} — {hi?"CAO":"THẤP"} ({hi?fd.hi:fd.lo}%) · {pct}%<span className="unit">1.000 VNĐ</span></div>
  <div className="table-scroll"><table><thead><tr><th>Năm/Tuổi</th><th>Phí BH</th><th>Đầu tư</th><th>Phí RR</th><th>Phí QL</th><th>Rút TK</th><th>TK CB</th><th>TK ĐT</th><th>TK HĐ</th><th>GTHL</th></tr></thead>
  <tbody>{d.map(row=><tr key={row.y}><td className="sticky-col">{row.y}/{row.ca}</td><td>{row.yTp>0?fm(row.yTp):""}</td><td>{row.ti>0?fm(row.ti*r):""}</td><td>{fm((hi?row.rf:row.rfL)*r)}</td><td>{fm(row.af*r)}</td><td>{(hi?row.wdH:row.wdL)>0?fm((hi?row.wdH:row.wdL)*r):""}</td><td>{fm((hi?row.gbH:row.gbL)*r)}</td><td>{fm((hi?row.geH:row.geL)*r)}</td><td>{fm((hi?row.gH:row.gL)*r)}</td><td>{fm((hi?row.hlH:row.hlL)*r)}</td></tr>)}</tbody></table></div></div>
);}

// ── Main App ──
export default function App(){
  const [age,setAge]=useState(43),[gender,setGender]=useState("male");
  const [sa,setSa]=useState(1500000),[bp,setBp]=useState(100000);
  const [py,setPy]=useState(5),[ep,setEp]=useState(0);
  const [fa,setFa]=useState({baoToan:0,tichLuy:0,onDinh:0,canBang:0,phatTrien:0,tangTruong:100,hungThinh:0});
  const [tab,setTab]=useState("fee5"),[go,setGo]=useState(false),[exporting,setExporting]=useState(false);
  const pdfRef=useRef(null);
  const tot=Object.values(fa).reduce((a,b)=>a+b,0);
  const chg=useCallback((k,v)=>setFa(p=>({...p,[k]:Math.max(0,Math.min(100,v))})),[]);
  const p5=useMemo(()=>({age,sa,bp,py,ep,fa}),[age,sa,bp,py,ep,fa]);
  const p3=useMemo(()=>({...p5,py:3,ep:0}),[p5]);
  const r5=useMemo(()=>go&&tot===100?calc(p5):[],[go,p5,tot]);
  const r3=useMemo(()=>go&&tot===100?calc(p3):[],[go,p3,tot]);
  const actF=useMemo(()=>Object.entries(fa).filter(([,v])=>v>0),[fa]);
  const ok=tot===100&&bp>0&&sa>0;

  const handlePDF=async()=>{setExporting(true);try{await doPDF(pdfRef,{age,sa});}catch(e){console.error(e);alert("Xuất PDF thất bại");}setExporting(false);};

  const infoLine=`${gender==="male"?"Nam":"Nữ"}, ${age} tuổi · STBH: ${fm(sa)} nghìn · Phí CB: ${fm(bp)} nghìn/năm · Đóng ${py} năm${ep>0?` · Phí ĐT: ${fm(ep)} nghìn/năm`:""}`;
  const fundLine=actF.map(([k,p])=>`${FUNDS[k].name} ${p}%`).join(", ");

  const tabs=[{k:"fee5",l:`Phí (${py}N)`},{k:"hi5",l:`QL Cao (${py}N)`},{k:"lo5",l:`QL Thấp (${py}N)`},{k:"fee3",l:"Phí (3N)"},{k:"hi3",l:"QL Cao (3N)"},{k:"lo3",l:"QL Thấp (3N)"},{k:"fund",l:"Chi tiết Quỹ"}];

  return(
    <div className="app">
      <header className="header"><div className="header-inner">
        <div className="logo-area"><div className="logo-icon"><svg width="32" height="32" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="8" fill="#00A758"/><path d="M8 22V10h3v12H8zm5.5 0V10h3v12h-3zm5.5 0V10h3v12h-3z" fill="white"/></svg></div>
        <div><h1>Xanh Phú Quý — Kiến Tạo Gia Sản</h1><p className="subtitle">Công cụ minh họa bảo hiểm liên kết đơn vị · Manulife Việt Nam</p></div></div>
        <div className="badge">Công cụ tham khảo</div>
      </div></header>

      <main className="main">
        <section className="input-panel">
          <div className="panel-title"><span className="step-num">1</span> Thông tin khách hàng & sản phẩm</div>
          <div className="input-grid">
            <Inp label="Tuổi NĐBH" value={age} set={setAge} min={1} max={65} suffix="tuổi"/>
            <div className="input-field"><label>Giới tính</label><div className="radio-group">{["male","female"].map(g=><label key={g} className={`radio-btn ${gender===g?"active":""}`}><input type="radio" checked={gender===g} onChange={()=>setGender(g)}/>{g==="male"?"Nam":"Nữ"}</label>)}</div></div>
            <Inp label="Số Tiền Bảo Hiểm" value={sa} set={setSa} min={100000} step={50000} suffix="nghìn" note="1.500.000 = 1,5 tỷ"/>
            <Inp label="Phí BH Cơ Bản/năm" value={bp} set={setBp} min={10000} step={10000} suffix="nghìn" note="100.000 = 100 triệu"/>
            <Inp label="Thời hạn đóng phí" value={py} set={setPy} min={3} max={56} suffix="năm"/>
            <Inp label="Phí BH Đóng Thêm/năm" value={ep} set={setEp} min={0} step={10000} suffix="nghìn" note="Tùy chọn"/>
          </div>
          <div className="panel-title" style={{marginTop:24}}><span className="step-num">2</span> Phân bổ Quỹ đầu tư<span className={`alloc-badge ${tot===100?"ok":"error"}`}>Tổng: {tot}%</span></div>
          <div className="fund-grid">{Object.entries(FUNDS).map(([k,fd])=><div key={k} className="fund-row"><span className="fund-name">{fd.name}</span><div className="fund-input-wrap"><input type="number" min={0} max={100} step={5} value={fa[k]} onChange={e=>chg(k,Number(e.target.value))}/><span className="pct">%</span></div><span className="fund-rates">{fd.hi}% / {fd.lo}% · {fd.tag}</span></div>)}</div>
          {tot!==100&&<div className="alloc-warning">Tổng tỷ lệ phải = 100%</div>}
          <button className="calc-btn" disabled={!ok} onClick={()=>setGo(true)}>Tạo bảng minh họa</button>
        </section>

        {go&&r5.length>0&&<section className="results-section">
          <div className="results-header"><div className="results-top-row">
            <div><h2>Kết quả minh họa</h2><p>{infoLine}</p><p className="fund-info">Quỹ: {fundLine}</p></div>
            <button className="pdf-btn" onClick={handlePDF} disabled={exporting}>
              {exporting?<><span className="spinner"/>Đang xuất...</>:<><svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1v9m0 0L5 7m3 3l3-3M2 12v1.5A1.5 1.5 0 003.5 15h9a1.5 1.5 0 001.5-1.5V12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>Xuất PDF</>}
            </button>
          </div></div>

          <Cards d={r5} sa={sa} py={py}/>
          <div className="tab-bar">{tabs.map(t=><button key={t.k} className={`tab-btn ${tab===t.k?"active":""}`} onClick={()=>setTab(t.k)}>{t.l}</button>)}</div>
          <div className="table-container">
            {tab==="fee5"&&<FeeT d={r5}/>}
            {tab==="hi5"&&<BenT d={r5} hi={true}/>}
            {tab==="lo5"&&<BenT d={r5} hi={false}/>}
            {tab==="fee3"&&<FeeT d={r3}/>}
            {tab==="hi3"&&<BenT d={r3} hi={true}/>}
            {tab==="lo3"&&<BenT d={r3} hi={false}/>}
            {tab==="fund"&&actF.map(([k,pct])=><div key={k}><FDet fk={k} pct={pct} d={r5} hi={true}/><FDet fk={k} pct={pct} d={r5} hi={false}/></div>)}
          </div>

          {/* PDF hidden content */}
          <div ref={pdfRef} className="pdf-content">
            <div className="pdf-header-block">
              <h2>XANH PHÚ QUÝ — Kiến Tạo Gia Sản</h2>
              <p>Minh họa bảo hiểm liên kết đơn vị · Công cụ tham khảo</p>
              <p style={{marginTop:6}}>{infoLine}</p>
              <p>Quỹ: {fundLine}</p>
              <p style={{fontSize:10,color:"#999",marginTop:4}}>Ngày tạo: {new Date().toLocaleDateString("vi-VN")}</p>
            </div>
            <div className="pdf-section"><FeeT d={r5} title={`Bảng phí — Đóng ${py} năm`}/></div>
            <div className="pdf-section"><BenT d={r5} hi={true} title={`QL tỷ suất CAO (${r5[0]?.wH.toFixed(1)}%) — ${py}N`}/></div>
            <div className="pdf-section"><BenT d={r5} hi={false} title={`QL tỷ suất THẤP (${r5[0]?.wL.toFixed(1)}%) — ${py}N`}/></div>
            <div className="pdf-section"><FeeT d={r3} title="Bảng phí — Đóng 3 năm bắt buộc"/></div>
            <div className="pdf-section"><BenT d={r3} hi={true} title={`QL tỷ suất CAO — 3N`}/></div>
            <div className="pdf-section"><BenT d={r3} hi={false} title={`QL tỷ suất THẤP — 3N`}/></div>
            {actF.map(([k,pct])=><div key={k} className="pdf-section"><FDet fk={k} pct={pct} d={r5} hi={true}/><FDet fk={k} pct={pct} d={r5} hi={false}/></div>)}
            <div className="pdf-disclaimer">Công cụ tham khảo · Tỷ suất không đảm bảo · Kết quả Quỹ LKĐV có thể lỗ/lãi · KH chịu mọi rủi ro đầu tư</div>
          </div>

          <div className="disclaimer"><strong>Lưu ý:</strong> Công cụ tham khảo, không phải TLMHBH chính thức. Tỷ suất không đảm bảo. Kết quả Quỹ LKĐV có thể lỗ/lãi. KH chịu mọi rủi ro. Phí rủi ro là giá trị gần đúng.</div>
        </section>}
      </main>
      <footer className="footer">Công cụ tham khảo · Không phải sản phẩm chính thức của Manulife</footer>
    </div>
  );
}
