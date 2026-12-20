(() => {
  "use strict";
  const STORAGE_KEY = "northstar_dashboard_v1";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const money = value => new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0}).format(value);
  const todayISO = () => new Date().toISOString().slice(0,10);
  const initials = name => name.split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase();

  const seed = {
    customers: 1284, stock: 3642,
    transactions: [
      {id:"INV-2026-084",date:todayISO(),name:"Olivia Rhye",type:"Sale",amount:24500,status:"Paid"},
      {id:"PUR-2026-041",date:todayISO(),name:"Acme Supplies",type:"Purchase",amount:18750,status:"Paid"},
      {id:"INV-2026-083",date:"2026-12-18",name:"Phoenix Baker",type:"Sale",amount:12800,status:"Pending"},
      {id:"EXP-2026-026",date:"2026-12-18",name:"Office rent",type:"Expense",amount:22000,status:"Paid"},
      {id:"INV-2026-082",date:"2026-12-17",name:"Lana Steiner",type:"Sale",amount:35600,status:"Paid"},
      {id:"PUR-2026-040",date:"2026-12-17",name:"Global Traders",type:"Purchase",amount:9400,status:"Pending"},
      {id:"INV-2026-081",date:"2026-12-16",name:"Demi Wilkinson",type:"Sale",amount:8900,status:"Paid"},
      {id:"EXP-2026-025",date:"2026-12-15",name:"Internet & utilities",type:"Expense",amount:4650,status:"Paid"}
    ],
    activities: []
  };
  let state = loadState();
  let currentPage = 1;
  const pageSize = 5;
  let charts = {};

  function loadState(){
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(saved && Array.isArray(saved.transactions)) return {...structuredClone(seed),...saved};
    } catch(error){ console.warn("Dashboard data could not be loaded; using sample data.", error); }
    return structuredClone(seed);
  }
  function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  function showToast(message){
    $("#toastMessage").textContent = message;
    bootstrap.Toast.getOrCreateInstance($("#appToast"), {delay:2800}).show();
  }
  function formatDate(value){
    const date = new Date(value + "T00:00:00");
    return date.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
  }
  function filteredTransactions(){
    const query = $("#transactionSearch").value.trim().toLowerCase();
    const type = $("#typeFilter").value;
    const status = $("#statusFilter").value;
    return state.transactions.filter(item => {
      const matchesText = [item.id,item.name,item.type,item.status].join(" ").toLowerCase().includes(query);
      return matchesText && (type === "all" || item.type === type) && (status === "all" || item.status === status);
    });
  }
  function renderTransactions(){
    const items = filteredTransactions();
    const pages = Math.max(1,Math.ceil(items.length/pageSize));
    currentPage = Math.min(currentPage,pages);
    const start = (currentPage-1)*pageSize;
    const visible = items.slice(start,start+pageSize);
    $("#transactionBody").innerHTML = visible.length ? visible.map(item => {
      const typeClass = item.type.toLowerCase();
      return `<tr><td>${escapeHTML(item.id)}</td><td>${formatDate(item.date)}</td><td><div class="transaction-name"><span class="transaction-avatar ${typeClass}">${initials(item.name)}</span>${escapeHTML(item.name)}</div></td><td><span class="type-label">${escapeHTML(item.type)}</span></td><td><strong>${money(item.amount)}</strong></td><td><span class="status ${item.status.toLowerCase()}">${escapeHTML(item.status)}</span></td><td><button class="row-action" data-id="${escapeHTML(item.id)}" aria-label="View ${escapeHTML(item.id)}"><i class="bi bi-three-dots"></i></button></td></tr>`;
    }).join("") : `<tr><td colspan="7" class="text-center py-4 text-secondary">No transactions match your filters.</td></tr>`;
    $("#tableCount").textContent = items.length ? `Showing ${start+1}–${Math.min(start+pageSize,items.length)} of ${items.length} transactions` : "No transactions found";
    $("#pageNumber").textContent = `${currentPage} / ${pages}`;
    $("#prevPage").disabled = currentPage === 1;
    $("#nextPage").disabled = currentPage === pages;
  }
  function totals(){
    const sales = state.transactions.filter(x=>x.type==="Sale").reduce((s,x)=>s+x.amount,0);
    const purchases = state.transactions.filter(x=>x.type==="Purchase").reduce((s,x)=>s+x.amount,0);
    const expenses = state.transactions.filter(x=>x.type==="Expense").reduce((s,x)=>s+x.amount,0);
    const pending = state.transactions.filter(x=>x.status==="Pending").reduce((s,x)=>s+x.amount,0);
    return {sales,purchases,expenses,pending,profit:sales-purchases-expenses};
  }
  function renderStats(){
    const t=totals();
    $("#totalSales").textContent=money(t.sales);
    $("#totalPurchases").textContent=money(t.purchases);
    $("#totalRevenue").textContent=money(t.sales);
    $("#totalExpenses").textContent=money(t.expenses);
    $("#netProfit").textContent=money(t.profit);
    $("#totalCustomers").textContent=state.customers.toLocaleString("en-IN");
    $("#pendingPayments").textContent=money(t.pending);
    $("#availableStock").innerHTML=`${state.stock.toLocaleString("en-IN")} <small>units</small>`;
  }
  function renderActivities(){
    if(!state.activities.length) return;
    const existing = $("#activityList").innerHTML;
    $("#activityList").innerHTML = state.activities.map(a=>`<div class="activity-item"><span class="activity-icon ${a.color}"><i class="bi ${a.icon}"></i></span><div><strong>${escapeHTML(a.title)}</strong><p>${escapeHTML(a.description)}</p><time>${escapeHTML(a.time)}</time></div></div>`).join("") + existing;
  }
  function addActivity(title,description,icon="bi-check2-circle",color="green"){
    state.activities.unshift({title,description,icon,color,time:"Just now"});
    state.activities=state.activities.slice(0,5);
    saveState();
    $("#activityList").innerHTML=state.activities.map(a=>`<div class="activity-item"><span class="activity-icon ${a.color}"><i class="bi ${a.icon}"></i></span><div><strong>${escapeHTML(a.title)}</strong><p>${escapeHTML(a.description)}</p><time>${escapeHTML(a.time)}</time></div></div>`).join("");
  }
  function escapeHTML(value){
    return String(value).replace(/[&<>"']/g, char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  const chartFont={family:"DM Sans",size:10};
  function chartDefaults(){
    return {responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:"#172033",padding:10,titleFont:{family:"DM Sans",size:10},bodyFont:{family:"DM Sans",size:10},displayColors:false}},interaction:{intersect:false,mode:"index"}};
  }
  function initCharts(){
    if(!window.Chart) return;
    Chart.defaults.font.family="DM Sans";
    const gridColor=getComputedStyle(document.body).getPropertyValue("--line").trim()||"#edf0f5";
    charts.sales=new Chart($("#salesChart"),{type:"line",data:{labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],datasets:[{label:"Sales",data:[28,35,31,48,43,57,52,68,61,75,70,88],borderColor:"#655bea",backgroundColor:"rgba(101,91,234,.10)",fill:true,tension:.4,borderWidth:2,pointRadius:0,pointHoverRadius:4},{label:"Purchases",data:[18,22,25,29,26,35,31,39,34,42,39,46],borderColor:"#cbd1dc",backgroundColor:"transparent",tension:.4,borderWidth:2,borderDash:[4,4],pointRadius:0}]},options:{...chartDefaults(),plugins:{...chartDefaults().plugins,legend:{display:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{color:"#9aa3b2",font:chartFont}},y:{grid:{color:gridColor},border:{display:false},ticks:{color:"#9aa3b2",font:chartFont,callback:v=>`₹${v}k`}}}}});
    charts.revenue=new Chart($("#revenueChart"),{type:"doughnut",data:{labels:["Revenue","Expenses","Purchases"],datasets:[{data:[482500,86450,176200],backgroundColor:["#655bea","#f2a64a","#d9deea"],borderWidth:0,hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:"78%",plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.label}: ${money(c.raw)}`}}}}});
    charts.profit=new Chart($("#profitChart"),{type:"bar",data:{labels:["Jul","Aug","Sep","Oct","Nov","Dec"],datasets:[{data:[128,154,142,178,191,220],backgroundColor:["#dcd9ff","#d0ccff","#c2bdff","#aaa3ff","#8c82fa","#655bea"],borderRadius:5,barPercentage:.55}]},options:{...chartDefaults(),scales:{x:{grid:{display:false},border:{display:false},ticks:{color:"#9aa3b2",font:chartFont}},y:{grid:{color:gridColor},border:{display:false},ticks:{display:false}}}}});
    charts.category=new Chart($("#categoryChart"),{type:"doughnut",data:{labels:["Electronics","Accessories","Services","Others"],datasets:[{data:[42,28,18,12],backgroundColor:["#655bea","#65a2ed","#3bb9c6","#f2a64a"],borderWidth:0,hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:"65%",plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.label}: ${c.raw}%`}}}}});
  }
  function updateChartsForPeriod(){
    const p=$("#periodFilter").value;
    const multiplier={week:.22,month:1,quarter:2.8,year:10}[p]||1;
    if(charts.sales){charts.sales.data.datasets[0].data=[28,35,31,48,43,57,52,68,61,75,70,88].map(v=>Math.round(v*multiplier));charts.sales.data.datasets[1].data=[18,22,25,29,26,35,31,39,34,42,39,46].map(v=>Math.round(v*multiplier));charts.sales.update();}
    showToast(`Showing ${$("#periodFilter").selectedOptions[0].text.toLowerCase()} overview.`);
  }
  const modalConfig={
    sale:{title:"Create new sale",button:"Save sale",fields:[["customer","Customer name","text","e.g. Olivia Rhye"],["amount","Sale amount (₹)","number","Enter amount"],["status","Payment status","select",["Paid","Pending"]]]},
    customer:{title:"Add new customer",button:"Add customer",fields:[["name","Customer name","text","Full name"],["phone","Phone number","tel","10-digit mobile number"],["email","Email address","email","name@example.com"]]},
    product:{title:"Add new product",button:"Add product",fields:[["name","Product name","text","Product name"],["sku","Product code / SKU","text","e.g. PRD-1001"],["stock","Opening stock (units)","number","Quantity"]]},
    expense:{title:"Record a business expense",button:"Save expense",fields:[["name","Expense description","text","e.g. Office supplies"],["amount","Amount (₹)","number","Enter amount"],["status","Payment status","select",["Paid","Pending"]]]},
    report:{title:"Generate business report",button:"Download report",fields:[["period","Report period","select",["This month","This quarter","This year"]],["reportType","Report type","select",["Transactions","Sales summary","Expense summary","Inventory summary"]]]}
  };
  let activeAction="";
  function openAction(action){
    activeAction=action;
    const config=modalConfig[action];
    if(!config) return;
    $("#modalTitle").textContent=config.title;
    $("#saveActionBtn").innerHTML=`${config.button} <i class="bi bi-arrow-right ms-1"></i>`;
    $("#modalFields").innerHTML=config.fields.map(([name,label,type,placeholder])=>{
      let control;
      if(type==="select") control=`<select class="form-select" name="${name}" required>${placeholder.map(v=>`<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`).join("")}</select>`;
      else control=`<input class="form-control" name="${name}" type="${type}" placeholder="${escapeHTML(placeholder)}" ${type==="number"?'min="1" step="0.01"':''} required>`;
      return `<div class="field-group"><label class="form-label">${label}</label>${control}</div>`;
    }).join("");
    bootstrap.Modal.getOrCreateInstance($("#actionModal")).show();
  }
  function nextId(prefix){
    const year=new Date().getFullYear();
    const count=state.transactions.filter(x=>x.id.startsWith(prefix+"-"+year)).length+1;
    return `${prefix}-${year}-${String(count).padStart(3,"0")}`;
  }
  function submitAction(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const data=Object.fromEntries(form.entries());
    if(activeAction==="report"){downloadReport(data.reportType,data.period);bootstrap.Modal.getInstance($("#actionModal")).hide();return;}
    if(activeAction==="customer"){
      state.customers++;
      addActivity("New customer added",`${data.name} was added to your customer list.`,"bi-person-plus","purple");
      showToast(`${data.name} added successfully.`);
    } else if(activeAction==="product"){
      state.stock+=Number(data.stock);
      addActivity("New product added",`${data.name} added with ${Number(data.stock)} units.`,"bi-box-seam","blue");
      showToast(`${data.name} added to inventory.`);
    } else {
      const type=activeAction==="sale"?"Sale":"Expense";
      const transaction={id:nextId(type==="Sale"?"INV":"EXP"),date:todayISO(),name:data.customer||data.name,type,amount:Number(data.amount),status:data.status};
      if(!transaction.name||!Number.isFinite(transaction.amount)||transaction.amount<=0){showToast("Please enter valid details.");return;}
      state.transactions.unshift(transaction);
      addActivity(type==="Sale"?"New sale generated":"Expense recorded",`${money(transaction.amount)} — ${transaction.name}.`,type==="Sale"?"bi-receipt":"bi-wallet2",type==="Sale"?"blue":"orange");
      showToast(`${type} saved successfully.`);
    }
    saveState();renderStats();renderTransactions();
    bootstrap.Modal.getInstance($("#actionModal")).hide();
    event.currentTarget.reset();
  }
  function downloadReport(type="Transactions",period="This month"){
    const rows=[["Transaction ID","Date","Name","Type","Amount (INR)","Status"],...state.transactions.map(x=>[x.id,x.date,x.name,x.type,x.amount,x.status])];
    const csv=rows.map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob);const link=document.createElement("a");
    link.href=url;link.download=`northstar-${type.toLowerCase().replace(/\s+/g,"-")}-${period.toLowerCase().replace(/\s+/g,"-")}.csv`;
    document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);
    showToast("Your CSV report has been downloaded.");
  }
  function setTheme(dark){
    document.body.classList.toggle("dark",dark);
    $("#themeToggle").innerHTML=dark?'<i class="bi bi-sun"></i>':'<i class="bi bi-moon"></i>';
    localStorage.setItem("northstar_theme",dark?"dark":"light");
  }
  function init(){
    $("#todayDate").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
    setTheme(localStorage.getItem("northstar_theme")==="dark");
    renderStats();renderTransactions();renderActivities();initCharts();
    $$(".quick-action").forEach(button=>button.addEventListener("click",()=>openAction(button.dataset.action)));
    $("#actionForm").addEventListener("submit",submitAction);
    ["transactionSearch","typeFilter","statusFilter"].forEach(id=>$("#"+id).addEventListener(id==="transactionSearch"?"input":"change",()=>{currentPage=1;renderTransactions();}));
    $("#prevPage").addEventListener("click",()=>{currentPage=Math.max(1,currentPage-1);renderTransactions();});
    $("#nextPage").addEventListener("click",()=>{currentPage++;renderTransactions();});
    $("#periodFilter").addEventListener("change",updateChartsForPeriod);
    $("#themeToggle").addEventListener("click",()=>setTheme(!document.body.classList.contains("dark")));
    $("#sidebarToggle").addEventListener("click",()=>{
      if(window.innerWidth<=992){$("#sidebar").classList.toggle("mobile-open");document.querySelector(".sidebar-backdrop")?.classList.toggle("show");}
      else document.body.classList.toggle("sidebar-collapsed");
    });
    const backdrop=document.createElement("div");backdrop.className="sidebar-backdrop";document.body.appendChild(backdrop);
    backdrop.addEventListener("click",()=>{$("#sidebar").classList.remove("mobile-open");backdrop.classList.remove("show");});
    $$(".side-nav .nav-link").forEach(link=>link.addEventListener("click",event=>{
      event.preventDefault();$$(".side-nav .nav-link").forEach(item=>item.classList.remove("active"));link.classList.add("active");
      $("#breadcrumbTitle").textContent=link.dataset.section||"Dashboard";
      if(window.innerWidth<=992){$("#sidebar").classList.remove("mobile-open");backdrop.classList.remove("show");}
      if(link.dataset.section!=="Dashboard")showToast(`${link.dataset.section} section is represented in this dashboard demo.`);
    }));
    $("#globalSearch").addEventListener("input",event=>{$("#transactionSearch").value=event.target.value;currentPage=1;renderTransactions();});
    $("#globalSearch").addEventListener("keydown",event=>{if(event.key==="Enter")$("#transactionSearch").focus();});
    $("#exportBtn").addEventListener("click",()=>downloadReport());
    $("#viewAllBtn").addEventListener("click",()=>{$("#transactionSearch").value="";$("#typeFilter").value="all";$("#statusFilter").value="all";currentPage=1;renderTransactions();showToast("Showing all transactions.");});
    $("#markReadBtn").addEventListener("click",()=>{ $(".notification-dot").style.display="none";showToast("All notifications marked as read.");});
    $("#helpBtn").addEventListener("click",()=>showToast("Help centre demo: explore the dashboard quick actions to get started."));
    $("#activityViewBtn").addEventListener("click",()=>showToast("You are viewing the latest activity history."));
    $("#logoutBtn").addEventListener("click",event=>{event.preventDefault();showToast("Demo mode: no account session is connected.");});
    $("#profileLogout").addEventListener("click",()=>showToast("Demo mode: no account session is connected."));
    $("#transactionBody").addEventListener("click",event=>{const button=event.target.closest("[data-id]");if(button){const item=state.transactions.find(x=>x.id===button.dataset.id);if(item)showToast(`${item.id} · ${item.name} · ${money(item.amount)} · ${item.status}`);}});
    document.addEventListener("keydown",event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==="k"){event.preventDefault();$("#globalSearch").focus();}});
    window.addEventListener("resize",()=>{if(window.innerWidth>992){$("#sidebar").classList.remove("mobile-open");backdrop.classList.remove("show");}});
  }
  document.addEventListener("DOMContentLoaded",init);
})();