class ThermiaCurveHistory extends HTMLElement {
  setConfig(config) { this.config = config; }
  set hass(value) {
    this._hass = value;
    if (!this.lastLoad || Date.now() - this.lastLoad > 300000) {
      this.lastLoad = Date.now();
      this.load();
    }
  }
  getCardSize() { return 7; }
  async load() {
    const prefix = this.config.prefix || 'thermia_itec';
    const p = prefix + '_thermia_';
    const ids = [
      'sensor.'+p+'utetemperatur_pump_07d0',
      'sensor.'+p+'borvarde_framledning_kandidat_0848',
      'sensor.'+p+'rumstemperatur_080c',
      'sensor.'+p+'rumsborvarde_03f4',
      'binary_sensor.'+p+'varmvatten_aktiv_0864_b1',
      'binary_sensor.'+p+'varmvatten_topp_up_aktiv_0864_b2',
      'binary_sensor.'+p+'avfrostning_byggnad_0864_b4',
      'binary_sensor.'+p+'avfrostning_varmvatten_0864_b5',
      'binary_sensor.'+p+'avfrostning_pagar_alla',
      'sensor.'+p+'framledning_07d0',
      'binary_sensor.'+p+'varme_aktiv_byggnad_0864_b0',
      'binary_sensor.'+p+'ren_varmedrift'
    ];
    try {
      const end = Date.now();
      const start = end - 7*86400000;
      const url = 'history/period/'+encodeURIComponent(new Date(start).toISOString())+
        '?filter_entity_id='+encodeURIComponent(ids.join(','))+'&end_time='+encodeURIComponent(new Date(end).toISOString())+'&minimal_response';
      const numeric=[...ids.slice(0,4),ids[9]];
      const [history, statistics] = await Promise.all([
        this._hass.callApi('GET',url),
        this._hass.callWS({type:'recorder/statistics_during_period', start_time:new Date(start).toISOString(), statistic_ids:numeric, period:'5minute', types:['mean']})
      ]);
      const samples = Object.fromEntries(ids.map(id=>[id,[]]));
      for (const list of history) {
        const id = list[0]?.entity_id;
        if (samples[id]) samples[id] = list.map(x=>({t:Date.parse(x.last_changed || x.last_updated),v:x.state})).filter(x=>Number.isFinite(x.t)).sort((a,b)=>a.t-b.t);
      }
      for (const id of numeric) {
        const rows=statistics[id]||[];
        if(rows.length) samples[id]=rows.map(x=>({t:typeof x.start==='number'?x.start:Date.parse(x.start),v:x.mean})).filter(x=>Number.isFinite(x.t)).sort((a,b)=>a.t-b.t);
      }
      const indexes = ids.map(()=>0), bins = new Map();
      for (let t=start;t<end;t+=600000) {
        const values=ids.map((id,i)=>{
          const rows=samples[id];
          while(indexes[i]+1<rows.length && rows[indexes[i]+1].t<=t) indexes[i]++;
          const row=rows[indexes[i]];
          return row && row.t<=t ? row.v : null;
        });
        if (values.slice(4,9).some(v=>v!=='off')) continue;
        const nums=values.slice(0,4).map(v=>v===null||v===''||v==='unknown'||v==='unavailable'?null:Number(v));
        if (!Number.isFinite(nums[0])) continue;
        const key=Math.round(nums[0]), bin=bins.get(key)||{n:0,sp:[],room:[],target:[],offset:[],supply:[]};
        bin.n++;
        [bin.sp,bin.room,bin.target].forEach((a,i)=>{if(Number.isFinite(nums[i+1]))a.push(nums[i+1])});
        if(Number.isFinite(nums[2]) && Number.isFinite(nums[3])) bin.offset.push(nums[2]-nums[3]);
        const pure=values[11]===null || values[11]==='unknown' || values[11]==='unavailable' ? values[10]==='on' : values[11]==='on';
        const supply=values[9]===null||values[9]===''||values[9]==='unknown'||values[9]==='unavailable'?null:Number(values[9]);
        if(pure && Number.isFinite(supply))bin.supply.push(supply);
        bins.set(key,bin);
      }
      const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
      const points=[...bins].filter(([,b])=>b.n>=6).sort((a,b)=>a[0]-b[0]).map(([x,b])=>({x,sp:mean(b.sp),room:mean(b.room),target:mean(b.target),offset:mean(b.offset),supply:b.supply.length>=3?mean(b.supply):null,hours:b.n/6}));
      this.render(points);
    } catch (error) {
      this.innerHTML='<ha-card style="padding:20px">Kunde inte läsa historiken. Försök igen om en stund.</ha-card>';
      console.error('Värmekurva',error);
    }
  }
  render(points) {
    const chart=(key,title,color,target=false)=>{
      const data=points.filter(p=>Number.isFinite(p[key]));
      if(!data.length)return '<section><h3>'+title+'</h3><p>Otillräcklig historik för en timme per utetemperatur.</p></section>';
      const xs=data.map(p=>p.x), ys=data.map(p=>p[key]);
      if(key==='sp') data.forEach(p=>{if(Number.isFinite(p.supply))ys.push(p.supply)});
      if(target) data.forEach(p=>{if(Number.isFinite(p.target))ys.push(p.target)});
      const xmin=Math.min(...xs)-1,xmax=Math.max(...xs)+1,ymin=Math.floor((Math.min(...ys)-.5)*2)/2,ymax=Math.ceil((Math.max(...ys)+.5)*2)/2;
      const px=x=>55+(x-xmin)/(xmax-xmin)*490,py=y=>210-(y-ymin)/(ymax-ymin)*175;
      const path=data.map((p,i)=>(i?'L':'M')+px(p.x).toFixed(1)+' '+py(p[key]).toFixed(1)).join(' ');
      const dots=data.map(p=>'<circle cx="'+px(p.x)+'" cy="'+py(p[key])+'" r="5" fill="'+color+'"><title>Ute '+p.x+' °C · '+p[key].toFixed(1)+' °C · '+p.hours.toFixed(1)+' h</title></circle>').join('');
      const spread=data.length>=2?Math.max(...xs)-Math.min(...xs):0;
      const avgX=xs.reduce((a,b)=>a+b,0)/xs.length;
      const avgY=data.reduce((a,p)=>a+p[key],0)/data.length;
      const divisor=data.reduce((a,p)=>a+(p.x-avgX)**2,0);
      const slope=divisor?data.reduce((a,p)=>a+(p.x-avgX)*(p[key]-avgY),0)/divisor:0;
      const trend=target&&spread>=3?'M'+px(Math.min(...xs))+' '+py(avgY+slope*(Math.min(...xs)-avgX))+'L'+px(Math.max(...xs))+' '+py(avgY+slope*(Math.max(...xs)-avgX)):'';
      const targets=target?data.filter(p=>Number.isFinite(p.target)).map((p,i)=>(i?'L':'M')+px(p.x)+' '+py(p.target)).join(' '):'';
      const supply=key==='sp'?data.filter(p=>Number.isFinite(p.supply)):[];
      const supplyPath=supply.map((p,i)=>(i?'L':'M')+px(p.x)+' '+py(p.supply)).join(' ');
      const ticks=Array.from({length:5},(_,i)=>{const y=ymin+(ymax-ymin)*i/4;return '<path d="M55 '+py(y)+'H545" stroke="#ddd"/><text x="48" y="'+(py(y)+4)+'" text-anchor="end">'+y.toFixed(1)+'</text>'}).join('');
      return '<section><h3>'+title+'</h3><svg viewBox="0 0 570 255" role="img" aria-label="'+title+'">'+ticks+(target?'':'<path d="'+path+'" stroke="'+color+'" stroke-width="2.5" fill="none"/>')+(supplyPath?'<path d="'+supplyPath+'" fill="none" stroke="#e58935" stroke-width="2" stroke-dasharray="6 4"/>':'')+(trend?'<path d="'+trend+'" fill="none" stroke="#26333a" stroke-width="1.5"/>':'')+(targets?'<path d="'+targets+'" fill="none" stroke="#808b9d" stroke-dasharray="5 5"/>':'')+dots+'<text x="55" y="235">'+xmin+' °C</text><text x="545" y="235" text-anchor="end">'+xmax+' °C</text><text x="300" y="253" text-anchor="middle">Utetemperatur °C</text></svg><small>'+data.length+' temperaturpunkter · minst 1 timmes data per punkt'+(target?' · streckad linje visar rumsbörvärdet · mörk linje visar trend':' · streckad linje visar uppmätt framledning vid värmedrift')+'</small></section>';
    };
    const regions=[-5,0,5].map(point=>{
      const selected=points.filter(p=>Math.abs(p.x-point)<=2 && p.offset!==null);
      const hours=selected.reduce((sum,p)=>sum+p.hours,0);
      return hours>=3?{point,hours,offset:selected.reduce((sum,p)=>sum+p.offset*p.hours,0)/hours}:null;
    }).filter(Boolean);
    let title='För lite data ännu';
    let detail='Det behövs minst 3 timmar kring två av punkterna −5, 0 och +5 °C ute.';
    let strength='';
    const grade=(size,hours)=>size>=1 && hours>=24?'Tydligt underlag':size>=.7 && hours>=8?'Måttligt underlag':'Svagt underlag';
    const signed=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(1)+' °C';
    if(regions.length>=2){
      const cold=regions.find(r=>r.point===-5), mild=regions.find(r=>r.point===5);
      const diff=cold&&mild?mild.offset-cold.offset:0;
      if(cold&&mild&&Math.min(cold.hours,mild.hours)>=6&&Math.abs(diff)>=.6){
        const raise=diff>0;
        title=(raise?'Höj':'Sänk')+' lutningen: KURVA ett steg '+(raise?'upp':'ner');
        detail='Rummet är '+signed(cold.offset)+' vid −5 ute och '+signed(mild.offset)+' vid +5 ute.';
        strength=grade(Math.abs(diff),Math.min(cold.hours,mild.hours));
      }else if(regions.every(r=>r.offset>=.5)||regions.every(r=>r.offset<=-.5)){
        const warm=regions[0].offset>0;
        title=(warm?'Sänk':'Höj')+' nivån: Kurva −5, 0 och +5 ett steg '+(warm?'ner':'upp')+' var';
        detail='Rummet ligger '+(warm?'över':'under')+' börvärdet i alla temperaturer med data.';
        strength=grade(Math.min(...regions.map(r=>Math.abs(r.offset))),Math.min(...regions.map(r=>r.hours)));
      }else{
        const worst=regions.reduce((a,b)=>Math.abs(a.offset)>=Math.abs(b.offset)?a:b);
        if(Math.abs(worst.offset)>=.5){
          const warm=worst.offset>0;
          title=(warm?'Sänk':'Höj')+' Kurva '+(worst.point>0?'+':'')+worst.point+' ett steg';
          detail='Rummet är '+signed(worst.offset)+' när det är runt '+(worst.point>0?'+':'')+worst.point+' °C ute.';
          strength=grade(Math.abs(worst.offset),worst.hours);
        }else{
          title='Kurvan ser bra ut';
          detail='Rummet ligger inom ±0,5 °C från börvärdet runt alla punkter med data. Ingen ändring behövs.';
        }
      }
    }
    const regionHtml=[-5,0,5].map(point=>{
      const r=regions.find(x=>x.point===point);
      return '<div><small>vid '+(point>0?'+':'')+point+' °C</small><br><b style="color:'+(r&&Math.abs(r.offset)>=.5?'#c06b25':'#139e84')+'">'+(r?signed(r.offset):'För lite data')+'</b><br><small>'+(r?Math.floor(r.hours)+' h':'')+'</small></div>';
    }).join('');
    const verdict='<div style="border-top:1px solid var(--divider-color);margin-top:16px;padding-top:16px"><strong>'+title+'</strong><div style="margin-top:5px;color:var(--secondary-text-color)">'+detail+'</div>'+(strength?'<small>'+strength+'</small>':'')+'<div style="display:flex;gap:25px;flex-wrap:wrap;margin-top:12px">'+regionHtml+'</div><small>Bedömningen använder samma tumregler som iOS-appen.</small></div>';
    const rows=points.map(p=>'<tr><td>'+p.x+'°</td><td>'+(p.sp===null?'–':p.sp.toFixed(1))+'</td><td>'+(p.supply===null?'–':p.supply.toFixed(1))+'</td><td>'+(p.room===null?'–':p.room.toFixed(1))+'</td><td>'+p.hours.toFixed(1)+' h</td></tr>').join('');
    this.innerHTML='<ha-card><style>ha-card{padding:18px;border-radius:20px}.curve-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:26px}h3{margin:0 0 10px}svg{width:100%;font-size:11px;fill:var(--secondary-text-color)}small{color:var(--secondary-text-color)}table{width:100%;border-collapse:collapse;font-size:14px}td,th{padding:9px;text-align:right;border-bottom:1px solid var(--divider-color)}td:first-child,th:first-child{text-align:left}</style><div style="font-size:11px;color:#139b91;font-weight:700;letter-spacing:.1em">VÄRMEKURVA · 7 DYGN</div><div class="curve-grid">'+chart('sp','Framledningens börvärde mot ute','#139b91')+'<div>'+chart('room','Rumstemperatur mot ute','#139e84',true)+verdict+'</div></div><p style="font-size:12px;color:var(--secondary-text-color)">Medelvärden per grad ute. Varmvatten och avfrostning är exkluderade. Framledningens börvärde är ett kandidatvärde.</p><details><summary>Visa värden per grad ute</summary><table><thead><tr><th>Ute</th><th>Börvärde</th><th>Fram</th><th>Rum</th><th>Tid</th></tr></thead><tbody>'+rows+'</tbody></table></details></ha-card>';
  }
}
customElements.define('thermia-curve-history',ThermiaCurveHistory);
