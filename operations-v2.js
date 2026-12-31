/* Sowers V2 operations. Keeps existing browser data key and schema. */
(function(){
"use strict";
const $=id=>document.getElementById(id), localDate=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const style=document.createElement("style");style.textContent=".v2grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;min-width:620px}.v2cell{min-height:80px;background:white;border:1px solid #e5e0d6;border-radius:7px;padding:5px;overflow-wrap:anywhere}.v2cell button{font-size:11px;padding:5px;width:100%;margin-top:3px;text-align:left}.v2selected{outline:2px solid #b47d50}.v2warn{color:#985320}";document.head.append(style);
function addTab(n,label,html){const b=document.createElement("button");b.dataset.tab=n;b.textContent=label;document.querySelector("nav").append(b);const s=document.createElement("section");s.id="s"+n;s.innerHTML=html;document.querySelector("main").append(s);b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll("section").forEach(x=>x.classList.toggle("active",x===s));render()}}
const cal=document.createElement("div");cal.className="card";cal.innerHTML='<h3>Lịch tháng</h3><div class="row"><button class="secondary" id="v2prev">‹ Tháng trước</button><button class="secondary" id="v2today">Tháng này</button><button class="secondary" id="v2next">Tháng sau ›</button><button id="v2add">+ Booking ngày chọn</button></div><p id="v2date"></p><div style="overflow-x:auto"><div class="v2grid" id="v2grid"></div></div><p id="v2warn" class="v2warn"></p>'; $("bookingSummary").before(cal);
let chosen=localDate();
function setMonth(n){const v=$("bookingMonth").value||localDate().slice(0,7),[y,m]=v.split("-").map(Number),dt=new Date(y,m-1+n,1);$("bookingMonth").value=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0");chosen=$("bookingMonth").value+"-01";render()}
$("v2prev").onclick=()=>setMonth(-1);$("v2next").onclick=()=>setMonth(1);$("v2today").onclick=()=>{chosen=localDate();$("bookingMonth").value=chosen.slice(0,7);render()};$("v2add").onclick=()=>{editb("");$("date").value=chosen};$("bookingMonth").onchange=()=>{chosen=$("bookingMonth").value+"-01";render()};
function warnings(arr){const groups=new Map(),out=[];for(const b of arr.filter(isActive)){const k=modeOf(b)==="Group"?"G|"+classKey(b):"B|"+b.id;if(!groups.has(k))groups.set(k,{b,n:0});const c=groups.get(k);c.n+=Number(b.guests);if(b.sessionId&&(c.b.time!==b.time||c.b.teacher!==b.teacher))out.push(b.date+": lớp ghép "+b.sessionId+" không thống nhất giờ/người dạy")}const a=[...groups.values()];const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));for(let i=0;i<a.length;i++){const {b,n}=a[i],cap=Number(w(b.workshop)?.capacity);if(cap>0&&n>cap)out.push(b.date+": vượt sức chứa "+n+"/"+cap);for(let j=i+1;j<a.length;j++){const c=a[j].b;if(!b.time||!c.time||b.date!==c.date||modeOf(b)==="DIY"||modeOf(c)==="DIY"||!b.teacher?.trim()||b.teacher.trim().toLowerCase()!==c.teacher?.trim().toLowerCase())continue;const x=minutes(b.time),y=minutes(c.time),dx=bookingHours(b)*60,dy=bookingHours(c)*60;if(x<y+dy&&y<x+dx)out.push(b.date+": "+b.teacher+" trùng giờ "+b.time+" / "+c.time)}}return [...new Set(out)]}
function drawCalendar(){const month=$("bookingMonth").value;if(!month)return;if(!chosen.startsWith(month))chosen=month+"-01";const [y,m]=month.split("-").map(Number),offset=(new Date(y,m-1,1).getDay()+6)%7,n=new Date(y,m,0).getDate(),arr=d.bookings.filter(b=>b.date.startsWith(month)&&b.status!=="Cancelled");let h=["T2","T3","T4","T5","T6","T7","CN"].map(s=>'<b>'+s+'</b>').join("")+"<div></div>".repeat(offset);for(let i=1;i<=n;i++){const date=month+"-"+String(i).padStart(2,"0");h+='<div class="v2cell '+(date===chosen?"v2selected":"")+'"><button class="secondary" data-v2day="'+date+'">'+i+'</button>'+arr.filter(b=>b.date===date).map(b=>'<button class="'+(b.status==="Inquiry"?"secondary":"")+'" data-v2booking="'+esc(b.id)+'">'+esc((w(b.workshop)?.name||"Workshop")+" · "+bookingHoursLabel(b)+" · "+b.guests+" khách")+'</button>').join("")+'</div>'} $("v2grid").innerHTML=h;$("v2date").textContent="Ngày chọn: "+chosen+" • Không hiển thị booking hủy";$("v2grid").querySelectorAll("[data-v2day]").forEach(b=>b.onclick=()=>{chosen=b.dataset.v2day;drawCalendar()});$("v2grid").querySelectorAll("[data-v2booking]").forEach(b=>b.onclick=()=>editb(b.dataset.v2booking));const a=warnings(arr);$("v2warn").textContent=a.length?"Cảnh báo: "+a.join(" | "):"Không phát hiện trùng giảng viên hoặc quá sức chứa trong booking xác nhận."}
addTab("9","Thanh toán",'<h2>Thanh toán & công nợ</h2><p>Thực thu theo ngày giao dịch, tách khỏi doanh thu theo lịch workshop. Booking cũ chưa có giao dịch cần đối soát; không mặc định đã thanh toán.</p><div class="field"><label>Tháng giao dịch<input type="month" id="v2month"></label></div><div class="cards"><div class="card">Tiền thu<div class="money" id="v2in"></div></div><div class="card">Hoàn tiền<div class="money" id="v2out"></div></div><div class="card">Thực thu ròng<div class="money" id="v2net"></div></div><div class="card">Còn phải thu (mọi tháng)<div class="money" id="v2due"></div></div></div><form id="v2form" class="card"><h3>Ghi nhận giao dịch</h3><div class="row"><div class="field"><label>Booking<select id="v2bid" required></select></label></div><div class="field"><label>Ngày<input type="date" id="v2pdate" required></label></div><div class="field"><label>Loại<select id="v2kind"><option value="deposit">Tiền cọc</option><option value="payment">Thanh toán</option><option value="refund">Hoàn tiền</option></select></label></div><div class="field"><label>Số tiền (VND)<input type="number" min="1" step="1" id="v2amount" required></label></div><div class="field"><label>Phương thức<select id="v2method"><option>Tiền mặt</option><option>Chuyển khoản</option><option>Thẻ</option><option>Khác</option></select></label></div><div class="field"><label>Ghi chú<input id="v2note" maxlength="150"></label></div></div><button>Ghi nhận</button></form><h3>Đối soát booking</h3><div class="card scroll"><table><thead><tr><th>Booking</th><th>Trạng thái</th><th>Giá trị</th><th>Đã thu ròng</th><th>Còn thu</th><th>Đối soát</th></tr></thead><tbody id="v2balances"></tbody></table></div><h3>Giao dịch trong tháng</h3><div class="card scroll"><table><thead><tr><th>Ngày</th><th>Booking</th><th>Loại</th><th>Số tiền</th><th>Phương thức</th><th>Ghi chú</th><th></th></tr></thead><tbody id="v2ledger"></tbody></table></div>');
function ensure(){if(!Array.isArray(d.payments))d.payments=[]}
const total=b=>Number(b.price)*Number(b.guests)||0, label=b=>b.date+" · "+(w(b.workshop)?.name||"Workshop")+" · "+b.customer;
function net(id){return d.payments.filter(p=>p.bookingId===id).reduce((s,p)=>s+(p.kind==="refund"?-1:1)*Number(p.amount),0)}
function due(b){return isActive(b)?Math.max(0,total(b)-net(b.id)):0}
function drawPayments(){ensure();const month=$("v2month").value,rows=d.payments.filter(p=>p.date.startsWith(month)),incoming=rows.filter(p=>p.kind!=="refund").reduce((s,p)=>s+Number(p.amount),0),out=rows.filter(p=>p.kind==="refund").reduce((s,p)=>s+Number(p.amount),0);["v2in","v2out","v2net","v2due"].forEach((id,i)=>$(id).textContent=fmt([incoming,out,incoming-out,d.bookings.reduce((s,b)=>s+due(b),0)][i]));const before=$("v2bid").value;$("v2bid").innerHTML=d.bookings.map(b=>'<option value="'+esc(b.id)+'">'+esc(label(b))+'</option>').join("");if(d.bookings.some(b=>b.id===before))$("v2bid").value=before;$("v2balances").innerHTML=d.bookings.map(b=>{const n=net(b.id),has=d.payments.some(p=>p.bookingId===b.id),status=!has?"Chưa đối soát":b.status==="Cancelled"?(n>0?"Còn tiền giữ":"Đã hoàn/không giữ tiền"):n>=total(b)?"Đã thanh toán":n>0?"Một phần":"Chưa thanh toán";return '<tr><td>'+esc(label(b))+'</td><td>'+esc(b.status)+'</td><td>'+fmt(total(b))+'</td><td>'+fmt(n)+'</td><td>'+fmt(due(b))+'</td><td>'+status+'</td></tr>'}).join("");$("v2ledger").innerHTML=rows.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>'<tr><td>'+esc(p.date)+'</td><td>'+esc(d.bookings.find(b=>b.id===p.bookingId)?label(d.bookings.find(b=>b.id===p.bookingId)):p.bookingId)+'</td><td>'+({deposit:"Cọc",payment:"Thanh toán",refund:"Hoàn tiền"}[p.kind]||"Khác")+'</td><td>'+fmt(p.amount)+'</td><td>'+esc(p.method)+'</td><td>'+esc(p.note)+'</td><td><button class="secondary" data-v2remove="'+esc(p.id)+'">Xóa nhập sai</button></td></tr>').join("");$("v2ledger").querySelectorAll("[data-v2remove]").forEach(b=>b.onclick=()=>{const p=d.payments.find(x=>x.id===b.dataset.v2remove);if(!p)return;if(p.kind!=="refund"&&net(p.bookingId)<p.amount){alert("Cần xử lý giao dịch hoàn tiền liên quan trước.");return}if(confirm("Xóa giao dịch nhập sai? Chỉ dùng khi ghi nhầm, không dùng thay cho hoàn tiền.")){d.payments=d.payments.filter(x=>x.id!==p.id);save();render()}})}
$("v2month").value=localDate().slice(0,7);$("v2pdate").value=localDate();$("v2month").onchange=drawPayments;$("v2form").onsubmit=e=>{e.preventDefault();ensure();const b=d.bookings.find(x=>x.id===$("v2bid").value),amount=Number($("v2amount").value),kind=$("v2kind").value;if(!b||!Number.isSafeInteger(amount)||amount<=0)return alert("Kiểm tra booking và số tiền.");if(kind==="refund"&&amount>net(b.id))return alert("Hoàn tiền vượt quá số đã thu.");if(kind!=="refund"&&b.status==="Cancelled")return alert("Booking đã hủy; chỉ ghi nhận hoàn tiền.");if(kind!=="refund"&&net(b.id)+amount>total(b)&&!confirm("Số tiền vượt giá trị booking. Tiếp tục?"))return;d.payments.push({id:uid(),bookingId:b.id,date:$("v2pdate").value,kind,amount,method:$("v2method").value,note:$("v2note").value});save();$("v2amount").value="";$("v2note").value="";render()};
const overview=document.createElement("div");overview.className="card";overview.innerHTML='<h3>Thực thu theo tháng báo cáo</h3><div class="money" id="v2overview"></div><small>Thu trừ hoàn tiền theo ngày giao dịch; không phải lợi nhuận.</small>';$("s0").append(overview);
const baseRender=render;render=function(){baseRender();drawCalendar();drawPayments();$("v2overview").textContent=fmt(d.payments.filter(p=>p.date.startsWith($("month").value)).reduce((s,p)=>s+(p.kind==="refund"?-1:1)*Number(p.amount),0))};$("month").onchange=render;

const config = window.SOWERS_AUTH_CONFIG || {};
const app = document.querySelector("main");
const savedOnDevice = deep(d);
const entry = document.createElement("div");
entry.className = "card";
entry.style.cssText = "max-width:420px;margin:30px auto";
entry.innerHTML = `
  <h2>Đăng nhập SOWERS</h2>
  <form id="sowers-login">
    <div class="field"><label>Email<input type="email" autocomplete="email" required></label></div>
    <button>Gửi link đăng nhập</button>
  </form>
  <form id="sowers-otp" hidden>
    <div class="field"><label>Mã xác thực (nếu email có mã)<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required></label></div>
    <button>Xác thực</button>
  </form>
  <button id="sowers-start" hidden>Dùng dữ liệu trên máy này</button>
  <p id="sowers-entry-status" role="status"></p>`;
app.before(entry);
app.hidden = true;
const toolbar = document.createElement("div");
toolbar.className = "row";
toolbar.innerHTML = `
  <p id="sowers-status" role="status" aria-live="polite"></p>
  <button id="sowers-retry" class="secondary" hidden>Thử lưu lại</button>
  <button id="sowers-latest" class="secondary" hidden>Tải bản chung và lưu bản nháp</button>
  <button id="sowers-logout" class="secondary">Đăng xuất</button>`;
app.prepend(toolbar);
let session, base, version, pendingKey, saving = false, editing = false, refreshing = false, revision = 0;
const login = $("sowers-login");
const otp = $("sowers-otp");
const sessionKey = "sowers-email-session:" + config.url;
let requestedEmail = "";
const start = $("sowers-start");
const retry = $("sowers-retry");
const latest = $("sowers-latest");
const logout = $("sowers-logout");
const status = message => ($(app.hidden ? "sowers-entry-status" : "sowers-status").textContent = message);
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url) && !!config.anonKey;
async function request(path, options = {}, access = session?.access_token) {
  const response = await fetch(config.url + path, {
    ...options,
    headers: {
      apikey: config.anonKey,
      "Content-Type": "application/json",
      ...(access ? {Authorization: "Bearer " + access} : {}),
      ...options.headers
    }
  });
  if (!response.ok) {
    const error = new Error("Không kết nối được với SOWERS (HTTP " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  const body = response.status === 204 ? "" : await response.text();
  return body ? JSON.parse(body) : null;
}
async function api(path, options) {
  if (session?.refresh_token && Date.now() >= session.expiresAt) {
    installSession(await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST", body: JSON.stringify({refresh_token: session.refresh_token})
    }, ""));
  }
  return request(path, options);
}
function installSession(data) {
  if (!data?.access_token || !data?.refresh_token) throw new Error("Phiên đăng nhập không hợp lệ.");
  session = {access_token: data.access_token, refresh_token: data.refresh_token,
    expiresAt: Date.now() + (Math.max(0, Number(data.expires_in || 3600) - 60)) * 1000};
  try { sessionStorage.setItem(sessionKey, JSON.stringify(session)); } catch {}
}
function discardSession() {
  session = null;
  try { sessionStorage.removeItem(sessionKey); } catch {}
}
async function finishEmailLogin(data) {
  installSession(data);
  await openWorkspace();
  otp.hidden = true;
}
function loginFailed(message) {
  discardSession();
  login.hidden = false;
  start.hidden = true;
  status(message);
}
async function readWorkspace() {
  const [row] = await api("/rest/v1/sowers_workspace?id=eq.sowers&select=version,payload");
  if (row && !Array.isArray(row.payload.payments)) row.payload.payments = [];
  return row;
}
function redraw() {
  ensure();
  render();
  teamRender();
  matRender();
  renderCapital();
}
function useWorkspace(row) {
  base = deep(row.payload);
  d = deep(row.payload);
  version = row.version;
  redraw();
}
function showApp() {
  entry.hidden = true;
  app.hidden = false;
  status("Đã kết nối · Tự động lưu");
}
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  }
  return value;
}
const equal = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
function combine(original, draft, remote) {
  if (equal(original, draft)) return remote;
  if (equal(original, remote) || equal(draft, remote)) return draft;
  if ([original, draft, remote].every(value => Array.isArray(value) && value.every(item => item && typeof item.id === "string"))) {
    const maps = [original, draft, remote].map(list => new Map(list.map(item => [item.id, item])));
    const ids = new Set([...maps[2].keys(), ...maps[1].keys(), ...maps[0].keys()]);
    return [...ids].map(id => combine(...maps.map(map => map.get(id)))).filter(item => item !== undefined);
  }
  if ([original, draft, remote].every(value => value && typeof value === "object" && !Array.isArray(value))) {
    const keys = new Set([...Object.keys(remote), ...Object.keys(draft), ...Object.keys(original)]);
    return Object.fromEntries([...keys].map(key => [key, combine(original[key], draft[key], remote[key])]).filter(([, value]) => value !== undefined));
  }
  const error = new Error("Cùng một mục đã được sửa ở máy khác. Hãy tải bản chung và giữ bản nháp để đối chiếu.");
  error.conflict = true;
  throw error;
}
function writeDraft() {
  localStorage.setItem(pendingKey, JSON.stringify({base, payload: d}));
}
function clearDraft() {
  localStorage.removeItem(pendingKey);
}
function restoreDraft(row) {
  const draft = JSON.parse(localStorage.getItem(pendingKey) || "null");
  useWorkspace(row);
  if (!draft?.base || !draft?.payload) return;
  base = draft.base;
  d = draft.payload;
  editing = true;
  redraw();
  void flush();
}
const linhInventoryPurchases = [
  {
    marker: "linhEmbroideryFramesRecorded",
    matches: /^khung thêu(?:$|[\s,(–-])/,
    item: {id: "mat-linh-embroidery-frames", group: "Thêu tay", name: "Khung thêu",
      price: 38000, qty: 4, note: "Linh mua, thực trả 152.000đ cho 4 khung"}
  },
  {
    marker: "linhBrassMirrorBlanksRecorded",
    matches: /^phôi gương tròn màu đồng(?:$|[\s,(–-])/,
    item: {id: "mat-mirror-brass", group: "Thêu tay", name: "Phôi gương tròn màu đồng",
      price: 24360, qty: 10, note: "Linh mua, thực trả 243.600đ cho 10 cái"}
  }
];
function recordLinhInventoryPurchases(payload) {
  if (!Array.isArray(payload.materialCatalog)) return payload;
  return linhInventoryPurchases.reduce((current, {marker, matches, item}) => {
    if (current[marker]) return current;
    const existing = current.materialCatalog.some(material => material.id === item.id ||
      matches.test(String(material.name || "").trim().toLocaleLowerCase("vi")));
    return {...current, [marker]: true,
      materialCatalog: existing ? current.materialCatalog : [...current.materialCatalog, item]};
  }, payload);
}

const linhCapitalExpensesDec2026 = [
  {id: "caplinh-2026-10-30-poster-flyer", name: "In poster và flyer", payer: "Linh", amount: 205000, date: "2026-10-30", note: ""},
  {id: "caplinh-2026-12-26-poster-a4", name: "In poster A4", payer: "Linh", amount: 262000, date: "2026-12-26", note: ""},
  {id: "caplinh-2026-12-31-menu-a5-stand", name: "Giá treo Menu A5", payer: "Linh", amount: 120000, date: "2026-12-31", note: ""}
];
function recordLinhCapitalExpenses(payload) {
  if (payload.linhCapitalExpensesDec2026Recorded || !Array.isArray(payload.capitalExpenses)) return payload;
  const normalize = value => String(value || "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
  const capitalExpenses = [...payload.capitalExpenses];
  for (const item of linhCapitalExpensesDec2026) {
    if (!capitalExpenses.some(existing => existing.id === item.id ||
        (normalize(existing.payer) === normalize(item.payer) &&
        normalize(existing.name) === normalize(item.name) &&
        Number(existing.amount) === item.amount && existing.date === item.date))) {
      capitalExpenses.push({...item});
    }
  }
  return {...payload, capitalExpenses, linhCapitalExpensesDec2026Recorded: true};
}
function recordLinhPurchases(payload) {
  return recordLinhCapitalExpenses(recordLinhInventoryPurchases(payload));
}

async function includeLinhPurchases(row) {
  for (let attempt = 0; row && attempt < 4; attempt++) {
    const payload = recordLinhPurchases(row.payload);
    if (payload === row.payload) return row;
    const [updated] = await api("/rest/v1/sowers_workspace?id=eq.sowers&version=eq." + row.version, {
      method: "PATCH",
      headers: {Prefer: "return=representation"},
      body: JSON.stringify({payload, version: Number(row.version) + 1, updated_at: new Date().toISOString()})
    });
    if (updated) return updated;
    row = await readWorkspace();
  }
  return row;
}

async function openWorkspace() {
  const member = await api("/rest/v1/sowers_members?select=user_id");
  if (!member.length) throw new Error("Tài khoản chưa có quyền SOWERS.");
  pendingKey = "sowers-pending:" + member[0].user_id;
  const row = await includeLinhPurchases(await readWorkspace());
  login.hidden = true;
  if (!row) {
    start.hidden = false;
    status("Kho chung đang trống. Chỉ dùng nút bên dưới trên máy có dữ liệu đầy đủ nhất.");
    return;
  }
  showApp();
  restoreDraft(row);
}
login.onsubmit = async event => {
  event.preventDefault();
  const [email, button] = login.elements;
  button.disabled = true;
  otp.hidden = true;
  try {
    const address = email.value.trim();
    const redirect = new URL("./", location.href).href;
    await request("/auth/v1/otp?redirect_to=" + encodeURIComponent(redirect), {
      method: "POST", body: JSON.stringify({email: address, create_user: false})
    }, "");
    requestedEmail = address;
    otp.hidden = false;
    status("Kiểm tra hộp thư email (kể cả Spam) và mở link đăng nhập. Nếu nhận được mã, nhập mã bên dưới.");
  } catch (error) {
    status(error.status === 429 ? "Vui lòng chờ một phút trước khi gửi lại." :
      "Không thể gửi link. Hãy kiểm tra email đã được cấp quyền hoặc thử lại sau.");
  } finally {
    button.disabled = false;
  }
};
otp.onsubmit = async event => {
  event.preventDefault();
  const [code, button] = otp.elements;
  if (!requestedEmail) return;
  button.disabled = true;
  try {
    const data = await request("/auth/v1/verify", {
      method: "POST", body: JSON.stringify({email: requestedEmail, token: code.value.trim(), type: "email"})
    }, "");
    await finishEmailLogin(data);
  } catch (error) {
    loginFailed(error.status === 400 || error.status === 403 ? "Mã xác thực không đúng hoặc đã hết hạn." : error.message);
  } finally {
    code.value = "";
    button.disabled = false;
  }
};
start.onclick = async () => {
  start.disabled = true;
  try {
    let row = await readWorkspace();
    if (!row) {
      if (!confirm("Dùng dữ liệu trên máy này làm bản chung đầu tiên cho Linh và Vân?")) return;
      try {
        [row] = await api("/rest/v1/sowers_workspace", {
          method: "POST", headers: {Prefer: "return=representation"},
          body: JSON.stringify({id: "sowers", version: 1, payload: recordLinhPurchases(savedOnDevice)})
        });
      } catch (error) {
        if (error.status !== 409) throw error;
        row = await readWorkspace();
      }
    }
    useWorkspace(await includeLinhPurchases(row));
    start.hidden = true;
    showApp();
  } catch (error) {
    status(error.message);
  } finally {
    start.disabled = false;
  }
};
window.sowersSave = () => {
  if (app.hidden || !base) return;
  revision++;
  editing = true;
  try { writeDraft(); } catch { status("Không thể giữ bản nháp trên máy."); }
  void flush();
};
async function flush() {
  if (saving || !editing || app.hidden) return;
  saving = true;
  logout.disabled = true;
  retry.hidden = latest.hidden = true;
  status("Đang lưu…");
  try {
    while (editing) {
      const draft = deep(d);
      const observedRevision = revision;
      let committed;
      for (let attempt = 0; attempt < 4 && !committed; attempt++) {
        const remote = await readWorkspace();
        if (!remote) throw new Error("Chưa tìm thấy dữ liệu chung.");
        const payload = combine(base, draft, remote.payload);
        if (equal(payload, remote.payload)) {
          committed = remote;
          break;
        }
        [committed] = await api("/rest/v1/sowers_workspace?id=eq.sowers&version=eq." + remote.version, {
          method: "PATCH", headers: {Prefer: "return=representation"},
          body: JSON.stringify({version: Number(remote.version) + 1, payload, updated_at: new Date().toISOString()})
        });
      }
      if (!committed) throw new Error("Dữ liệu đang được cập nhật. Hãy thử lưu lại.");
      if (revision === observedRevision) {
        useWorkspace(committed);
        editing = false;
        clearDraft();
      } else {
        base = deep(draft);
        writeDraft();
      }
    }
    status("Đã lưu vào SOWERS");
  } catch (error) {
    status(error.message + " Thay đổi vẫn đang ở bản nháp.");
    retry.hidden = !!error.conflict;
    latest.hidden = !error.conflict;
  } finally {
    saving = false;
    logout.disabled = false;
  }
}
retry.onclick = () => void flush();
latest.onclick = async () => {
  try {
    const row = await readWorkspace();
    if (!row) throw new Error("Chưa tìm thấy dữ liệu chung.");
    $("export").click();
    useWorkspace(row);
    editing = false;
    clearDraft();
    latest.hidden = true;
    status("Đã tải bản chung. Bản nháp đã được xuất thành tệp JSON.");
  } catch (error) {
    status(error.message);
  }
};
logout.onclick = async () => {
  if (editing && !confirm("Còn thay đổi chưa lưu lên SOWERS. Giữ bản nháp trên máy và đăng xuất?")) return;
  logout.disabled = true;
  try { await api("/auth/v1/logout", {method: "POST"}); } catch {}
  discardSession();
  location.reload();
};
async function refreshWorkspace() {
  if (app.hidden || saving || editing || refreshing || document.hidden || app.contains(document.activeElement)) return;
  const openForm = ["bf", "wf", "taskForm", "matForm", "capitalForm"].some(id => $(id) && $(id).getClientRects().length);
  if (openForm) return;
  refreshing = true;
  try {
    const row = await readWorkspace();
    if (!saving && !editing && !app.contains(document.activeElement) && row && row.version !== version) useWorkspace(row);
  } catch {} finally {
    refreshing = false;
  }
}
window.addEventListener("focus", refreshWorkspace);
setInterval(refreshWorkspace, 15000);

async function initializeEmailLogin() {
  const activation = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const activationToken = activation.get("access_token");
  const hasAuthError = activation.has("error") || activation.has("error_code") ||
    query.has("error") || query.has("error_code");
  if (!configured) {
    login.querySelector("button").disabled = true;
    status("Chưa cấu hình Supabase.");
    return;
  }
  if (activationToken || hasAuthError) {
    history.replaceState(null, "", location.pathname);
    if (hasAuthError) {
      loginFailed("Link đăng nhập không hợp lệ hoặc đã hết hạn. Hãy yêu cầu link mới.");
      return;
    }
    login.querySelector("button").disabled = true;
    try {
      status("Đang xác thực email…");
      await finishEmailLogin({
        access_token: activationToken,
        refresh_token: activation.get("refresh_token"),
        expires_in: Number(activation.get("expires_in")) || 3600
      });
    } catch (error) {
      loginFailed(error.message);
    } finally {
      login.querySelector("button").disabled = false;
    }
    return;
  }
  try {
    const cached = JSON.parse(sessionStorage.getItem(sessionKey) || "null");
    if (!cached?.access_token || !cached?.refresh_token || !Number.isFinite(cached.expiresAt)) return;
    session = cached;
    login.querySelector("button").disabled = true;
    status("Đang khôi phục phiên đăng nhập…");
    await openWorkspace();
  } catch {
    loginFailed("Phiên đăng nhập đã hết hạn. Hãy yêu cầu link mới.");
  } finally {
    login.querySelector("button").disabled = false;
  }
}
void initializeEmailLogin();
render();
})();
