// Marshall SMC Auto Setup engine — JS port of "DSI - SMC Auto Setup" v5 (default settings)
var CFG = {win:1000, mslen:5, oblast:5, volLen:20, minVol:1.2, slBuf:0.1, rr1:1.5, rr2:3.0, share:50,
  minRisk:0.3, maxRisk:3.0, wait:400, maxBars:200, maxOpen:8, maxDist:1.5, keep:6};

function rma(src, len){
  var out = new Array(src.length).fill(NaN), s = 0;
  for (var i = 0; i < src.length; i++){
    if (i < len - 1){ s += src[i]; continue; }
    if (i === len - 1){ s += src[i]; out[i] = s / len; }
    else out[i] = (out[i-1] * (len - 1) + src[i]) / len;
  }
  return out;
}
function atrArr(B, len){
  var tr = B.map(function(x, i){
    if (i === 0) return x.h - x.l;
    var pc = B[i-1].c;
    return Math.max(x.h - x.l, Math.abs(x.h - pc), Math.abs(x.l - pc));
  });
  return rma(tr, len);
}
function smaArr(src, len){
  var out = [], s = 0;
  for (var i = 0; i < src.length; i++){
    s += src[i]; if (i >= len) s -= src[i-len];
    out.push(i >= len - 1 ? s / len : NaN);
  }
  return out;
}

function computeSMC(B){
  var N = B.length, L = CFG.mslen;
  var A200 = atrArr(B, 200), A14 = atrArr(B, 14), VA = smaArr(B.map(function(x){return x.v;}), CFG.volLen);
  var w0 = Math.max(0, N - CFG.win);
  var ms = {start:0, bos:NaN, choch:NaN, loc:NaN, temp:NaN, trend:NaN, main:NaN, xloc:NaN};
  var blob = [], brob = [], up = NaN, dn = NaN;
  var php = [NaN], phn = [NaN], plp = [NaN], pln = [NaN];
  var setups = [], newObs = [], events = [], created = [];
  var st = {closed:0, losses:0, tp1:0, tp2:0, timeouts:0, cancelled:0, sumR:0};

  function find(b, useMax, useob){
    var n = b - ms.loc, end = (n - 1 > 0) ? n - 1 : n, mx = 0, mn = 99999999, idx = 0;
    if (isNaN(end)) end = -1;
    for (var i = 0; i <= end && b - i >= 0; i++){
      if (useMax){ mx = Math.max(B[b-i].h, mx); if (mx === B[b-i].h) idx = i; }
      else { mn = Math.min(B[b-i].l, mn); if (mn === B[b-i].l) idx = i; }
    }
    if (useob && b - idx - 1 >= 0){
      if (useMax){ if (B[b-idx-1].h > B[b-idx].h) idx++; }
      else { if (B[b-idx-1].l < B[b-idx].l) idx++; }
    }
    return idx;
  }
  function fnOB(bull, cords, idx, b){
    var j = b - idx; if (j < 0) return;
    var vol = B[j].v + B[b - Math.max(idx-1, 0)].v + B[b - Math.max(idx-2, 0)].v;
    var top = bull ? cords : B[j].h, btm = bull ? B[j].l : cords;
    newObs.push({bull:bull, top:top, btm:btm, idx:idx, vol:vol, avg:VA[j]});
    events.push({b:b, j:j, bull:bull, top:top, btm:btm, ratio:VA[j] > 0 ? vol / (3 * VA[j]) : NaN});
    (bull ? blob : brob).unshift({bull:bull, top:top, btm:btm, avg:(top+btm)/2, loc:j, vol:B[j].v});
  }
  function ovl(s, c){
    return (s.btm > c.btm && s.btm < c.top) || (s.top < c.top && s.btm > c.btm) ||
           (s.top > c.top && s.btm < c.btm) || (s.top < c.top && s.top > c.btm);
  }
  function overlap(){
    var i;
    for (i = blob.length - 1; i >= 1; i--) if (i < blob.length && ovl(blob[i], blob[0])) blob.splice(i, 1);
    for (i = brob.length - 1; i >= 1; i--) if (i < brob.length && ovl(brob[i], brob[0])) brob.splice(i, 1);
    if (blob.length && brob.length) for (i = blob.length - 1; i >= 0; i--){
      if (!blob.length || !brob.length) break; if (i >= blob.length) continue;
      if (ovl(blob[i], brob[0])) blob.splice(0, 1);
    }
    if (blob.length && brob.length) for (i = brob.length - 1; i >= 0; i--){
      if (!blob.length || !brob.length) break; if (i >= brob.length) continue;
      if (ovl(brob[i], blob[0])) brob.splice(0, 1);
    }
  }
  function mitigate(x){
    var i;
    for (i = blob.length - 1; i >= 0; i--) if (Math.min(x.c, x.o) < blob[i].btm) blob.splice(i, 1);
    for (i = brob.length - 1; i >= 0; i--) if (Math.max(x.c, x.o) > brob[i].top) brob.splice(i, 1);
  }

  function structureStep(b){
    var x = B[b], p = B[b-1] || x;
    var idbull = find(b, false, true), idbear = find(b, true, true);
    var jb = Math.max(0, b - idbear), ju = Math.max(0, b - idbull);
    var btmP = (B[jb].h - A200[jb]) < B[jb].l ? B[jb].l : B[jb].h - A200[jb];
    var topP = (B[ju].l + A200[ju]) > B[ju].h ? B[ju].h : B[ju].l + A200[ju];

    if (b - 2*L >= w0){
      var c = b - L, ch = B[c].h, cl = B[c].l, isH = true, isL = true;
      for (var k = 1; k <= L; k++){
        if (!(ch > B[c-k].h) || !(ch >= B[c+k].h)) isH = false;
        if (!(cl < B[c-k].l) || !(cl <= B[c+k].l)) isL = false;
      }
      if (isH){ phn.unshift(c); php.unshift(ch); }
      if (isL){ pln.unshift(c); plp.unshift(cl); }
    }
    if (php.length && x.h > php[0]){ php = []; phn = []; }
    if (plp.length && x.l < plp[0]){ plp = []; pln = []; }

    var cu = false, cd = false;
    if (isNaN(up)) up = x.h;
    if (isNaN(dn)) dn = x.l;
    if (x.h > up){ up = x.h; dn = x.l; cu = true; }
    if (x.l < dn){ up = x.h; dn = x.l; cd = true; }

    if (ms.start === 0) ms = {start:1, bos:x.h, choch:x.l, loc:b, temp:b, trend:0, main:NaN, xloc:b};

    if (ms.start === 1){
      if (x.l <= ms.choch && x.c >= ms.choch){ ms.choch = x.l; ms.xloc = b; }
      else if (x.h >= ms.bos && x.c <= ms.bos){ ms.bos = x.h; ms.xloc = b; }
      else if (x.c <= ms.choch){
        fnOB(true, topP, idbull, b);
        ms.trend = -1; ms.choch = ms.bos; ms.bos = NaN; ms.start = 2; ms.loc = b; ms.main = x.l; ms.temp = b; ms.xloc = b;
      } else if (x.c >= ms.bos){
        fnOB(false, btmP, idbear, b);
        ms.trend = 1; ms.bos = NaN; ms.start = 2; ms.loc = b; ms.main = x.h; ms.temp = b; ms.xloc = b;
      }
    }

    if (ms.start === 2){
      var tr = ms.trend, id;
      if (tr === -1){
        if (x.l <= ms.main){ ms.main = x.l; ms.temp = b; }
        if (b % L === 0 && !isNaN(ms.bos) && php.length > 0 && php[0] < ms.choch){
          ms.choch = php[0]; ms.loc = phn[0]; ms.xloc = phn[0]; ms.temp = phn[0];
        }
        if (isNaN(ms.bos) && cu && x.c > x.o && p.c > p.o){ ms.bos = ms.main; ms.loc = ms.temp; ms.xloc = ms.loc; }
        if (!isNaN(ms.bos) && x.l <= ms.bos && x.c >= ms.bos){ ms.bos = x.l; ms.xloc = b; }
        else if (!isNaN(ms.bos) && x.c <= ms.bos){
          fnOB(false, btmP, idbear, b);
          id = find(b, true, false); ms.xloc = b; ms.bos = NaN; ms.choch = B[b-id].h; ms.loc = b - id;
        }
        if (x.h >= ms.choch && x.c <= ms.choch){ ms.choch = x.h; ms.xloc = b; }
        else if (x.c >= ms.choch){
          fnOB(true, topP, idbull, b);
          id = find(b, false, false);
          ms.choch = isNaN(ms.bos) ? B[b-id].l : ms.bos;
          ms.bos = NaN; ms.main = x.h; ms.trend = 1; ms.loc = b; ms.xloc = b; ms.temp = b;
        }
      } else if (tr === 1){
        if (x.h >= ms.main){ ms.main = x.h; ms.temp = b; }
        if (isNaN(ms.bos) && cd && x.c < x.o && p.c < p.o){ ms.bos = ms.main; ms.loc = ms.temp; ms.xloc = ms.loc; }
        if (b % L === 0 && !isNaN(ms.bos) && plp.length > 0 && plp[0] > ms.choch){
          ms.choch = plp[0]; ms.loc = pln[0]; ms.xloc = pln[0]; ms.temp = pln[0];
        }
        if (!isNaN(ms.bos) && x.h >= ms.bos && x.c <= ms.bos){ ms.bos = x.h; ms.xloc = b; }
        else if (!isNaN(ms.bos) && x.c >= ms.bos){
          fnOB(true, topP, idbull, b);
          id = find(b, false, false); ms.xloc = b; ms.bos = NaN; ms.choch = B[b-id].l; ms.loc = b - id;
        }
        if (x.l <= ms.choch && x.c >= ms.choch){ ms.choch = x.l; ms.xloc = b; }
        else if (x.c <= ms.choch){
          fnOB(false, btmP, idbear, b);
          id = find(b, true, false);
          ms.choch = isNaN(ms.bos) ? B[b-id].h : ms.bos;
          ms.bos = NaN; ms.main = x.l; ms.trend = -1; ms.loc = b; ms.temp = b; ms.xloc = b;
        }
      }
    }
    mitigate(x);
    overlap();
  }

  function closeSetup(s, px, kind, b){
    var w = CFG.share / 100, rem = (px - s.entry) / s.risk * s.dir, r1 = (s.tp1 - s.entry) / s.risk * s.dir;
    var r = s.state === 2 ? w * r1 + (1 - w) * rem : rem;
    st.closed++; st.sumR += r;
    if (s.state === 2) st.tp1++;
    if (kind === "TP2") st.tp2++;
    if (kind === "SL" && s.state === 1) st.losses++;
    if (kind === "TIME") st.timeouts++;
    s.done = true; s.r = r; s.exit = b; s.kind = kind;
  }

  function auRun(b){
    var x = B[b], i, s;
    for (i = setups.length - 1; i >= 0; i--){
      s = setups[i];
      if (s.done || s.created === b) continue;
      var d = s.dir, jf = false;
      if (s.state === 0){
        var touched = d === 1 ? x.l <= s.entry : x.h >= s.entry;
        if (touched){ s.state = 1; s.fill = b; jf = true; }
        else if (b - s.created >= CFG.wait){ setups.splice(i, 1); st.cancelled++; continue; }
      }
      if (s.state === 1){
        var sh = d === 1 ? x.l <= s.sl : x.h >= s.sl, t1 = d === 1 ? x.h >= s.tp1 : x.l <= s.tp1;
        if (sh) closeSetup(s, s.sl, "SL", b);
        else if (t1 && !jf){ s.state = 2; s.tp1Bar = b; }
        else if (b - s.fill >= CFG.maxBars) closeSetup(s, x.c, "TIME", b);
      } else if (s.state === 2){
        var sh2 = d === 1 ? x.l <= s.entry : x.h >= s.entry, t2 = d === 1 ? x.h >= s.tp2 : x.l <= s.tp2;
        if (sh2) closeSetup(s, s.entry, "BE", b);
        else if (t2) closeSetup(s, s.tp2, "TP2", b);
        else if (b - s.fill >= CFG.maxBars) closeSetup(s, x.c, "TIME", b);
      }
    }
    var open = 0;
    setups.forEach(function(q){ if (!q.done) open++; });
    newObs.forEach(function(nb){
      var ratio = nb.avg > 0 ? nb.vol / (3 * nb.avg) : NaN;
      var volOk = isNaN(ratio) || ratio >= CFG.minVol;
      var edge = nb.bull ? nb.top : nb.btm, dist = Math.abs(x.c - edge) / x.c * 100;
      var distOk = CFG.maxDist <= 0 || dist <= CFG.maxDist;
      var entry = (nb.top + nb.btm) / 2, a = A14[b];
      var sl = nb.bull ? nb.btm - CFG.slBuf * a : nb.top + CFG.slBuf * a, risk = Math.abs(entry - sl);
      var sideOk = nb.bull ? entry < x.c : entry > x.c;
      var riskOk = risk >= CFG.minRisk * a && risk <= CFG.maxRisk * a;
      if (volOk && distOk && sideOk && riskOk){
        for (var k = setups.length - 1; k >= 0; k--){
          var w = setups[k];
          if (!w.done && w.state === 0){ setups.splice(k, 1); st.cancelled++; open--; }
        }
        if (open < CFG.maxOpen){
          var dir = nb.bull ? 1 : -1;
          var ns = {dir:dir, entry:entry, sl:sl, risk:risk, tp1:entry + dir*risk*CFG.rr1,
            tp2:entry + dir*risk*Math.max(CFG.rr2, CFG.rr1 + 0.1), created:b, x0:b - nb.idx,
            state:0, done:false, ratio:ratio};
          setups.push(ns); created.push(ns);
          open++;
        }
      }
    });
  }

  for (var b = 0; b < N; b++){
    newObs = [];
    if (b > N - 1 - CFG.win) structureStep(b);
    auRun(b);
  }
  return {blob:blob, brob:brob, setups:setups, st:st, events:events, created:created};
}
if (typeof module !== "undefined") module.exports = {computeSMC:computeSMC, CFG:CFG};
