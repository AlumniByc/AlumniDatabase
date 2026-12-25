(() => {
  document.body.dataset.appStarted = "true";
  const config = window.ALUMNI_CONFIG || { pageSize: 8, refreshIntervalMs: 300000, departments: [] };
  const samples = [
    ["Aarav Mehta","aarav.mehta@example.com","Computer Science",2022,"Stripe","Software Engineer","San Francisco, CA",""],
    ["Maya Iyer","maya.iyer@example.com","Business",2020,"Deloitte","Strategy Consultant","New York, NY",""],
    ["Noah Williams","noah.williams@example.com","Design",2021,"Figma","Product Designer","Brooklyn, NY",""],
    ["Ananya Rao","ananya.rao@example.com","Engineering",2019,"Tesla","Mechanical Engineer","Austin, TX",""],
    ["Leo Chen","leo.chen@example.com","Computer Science",2018,"Google","Senior Developer","Seattle, WA",""],
    ["Sofia Patel","sofia.patel@example.com","Arts & Humanities",2023,"The New Yorker","Editorial Fellow","Chicago, IL",""],
    ["Ethan Brooks","ethan.brooks@example.com","Business",2017,"JPMorgan Chase","VP, Product","Boston, MA",""],
    ["Isabella Kim","isabella.kim@example.com","Design",2022,"Airbnb","UX Researcher","Los Angeles, CA",""],
    ["Rohan Desai","rohan.desai@example.com","Engineering",2020,"SpaceX","Systems Engineer","Houston, TX",""],
    ["Amara Okafor","amara.okafor@example.com","Computer Science",2021,"Notion","Frontend Engineer","Portland, OR",""],
    ["Oliver James","oliver.james@example.com","Arts & Humanities",2016,"Penguin Random House","Writer & Editor","London, UK",""],
    ["Priya Nair","priya.nair@example.com","Business",2024,"McKinsey & Company","Business Analyst","Washington, DC",""],
    ["Gabriel Santos","gabriel.santos@example.com","Engineering",2018,"NVIDIA","Hardware Engineer","San Jose, CA",""],
    ["Chloe Martin","chloe.martin@example.com","Design",2019,"Canva","Brand Designer","Denver, CO",""],
    ["Dev Shah","dev.shah@example.com","Computer Science",2023,"Linear","Product Engineer","Remote",""],
    ["Zara Ali","zara.ali@example.com","Arts & Humanities",2020,"MoMA","Curatorial Assistant","New York, NY",""]
  ];
  const colors = { violet:["#eee9f6","#69558b"],blue:["#e6eef7","#4c6e94"],peach:["#faeee7","#98684d"],green:["#e8f3ec","#4d7b60"],rose:["#f7e9ec","#8c5361"] };
  const icons = ["⌘","◈","✳","⌬","❋","◉","◇","⌁"];
  let records = [], activeDepartment = "All alumni", activeCourse = "", query = "", sortKey = "name", sortDirection = 1, page = 1, toastTimer, refreshing = false, lastSheetUpdate = "Not yet updated", selectionMode = false;
  const selectedRecords = new Set();
  const $ = id => document.getElementById(id);
  const clean = value => String(value ?? "").trim();
  const norm = value => clean(value).toLowerCase().replace(/[^a-z0-9]/g, "");
  const esc = value => clean(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function sheetCsvUrl(url, gid="") {
    if (!url) return "";
    const parsed = new URL(url, window.location.href);
    if (parsed.protocol !== "https:" || parsed.hostname !== "docs.google.com") {
      throw new Error("Sheet URLs must be HTTPS Google Sheets links from docs.google.com");
    }
    if (/\/pubhtml(?:\/|$)/i.test(parsed.pathname)) parsed.pathname=parsed.pathname.replace(/\/pubhtml(?:\/|$)/i,"/pub");
    if (/\/pub(?:\/|$)/i.test(parsed.pathname)) {
      if(gid!="") { parsed.searchParams.set("gid",gid); parsed.searchParams.set("single","true"); }
      parsed.searchParams.set("output","csv");
      return parsed.toString();
    }
    const match=parsed.pathname.match(/^\/spreadsheets\/d\/([^/]+)(?:\/|$)/);
    if(!match)throw new Error("Unrecognized Google Sheets URL");
    return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${encodeURIComponent(gid||parsed.searchParams.get("gid")||"0")}`;
  }
  function parseCsv(text) {
    const rows = []; let row = [], cell = "", quoted = false;
    for (let i=0;i<text.length;i++) {
      const ch=text[i];
      if (ch==='"' && quoted && text[i+1]==='"') { cell+='"'; i++; }
      else if (ch==='"') quoted=!quoted;
      else if (ch==="," && !quoted) { row.push(cell); cell=""; }
      else if ((ch==="\n" || ch==="\r") && !quoted) { if(ch==="\r"&&text[i+1]==="\n")i++; row.push(cell); if(row.some(v=>v.trim()))rows.push(row); row=[]; cell=""; }
      else cell+=ch;
    }
    row.push(cell); if(row.some(v=>v.trim()))rows.push(row);
    return rows;
  }
  async function readCsvResponse(response, maxBytes = 5 * 1024 * 1024) {
    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new Error("Published CSV exceeds the 5 MB safety limit");
    }
    if (!response.body?.getReader) {
      const text = await response.text();
      if (new TextEncoder().encode(text).byteLength > maxBytes) {
        throw new Error("Published CSV exceeds the 5 MB safety limit");
      }
      return text;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error("Published CSV exceeds the 5 MB safety limit");
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  }
  const fieldAliases = {
    name:["name","fullname","alumniname","yourname","what is your name"],
    email:["email","emailaddress","emailid","mail","your email"],
    department:["department","major","school","faculty"],
    year:["graduationyear","classyear","yearofgraduation","yeargraduated","batch","graduatingyear"],
    company:["company","currentcompany","organization","employer","currentlyat"],
    title:["jobtitle","title","role","position","designation"],
    location:["location","city","currentlocation","whereareyoubased","address"],
    linkedin:["linkedin","linkedinurl","linkedinprofile"],
    course:["course","programname","degree","programme"]
  };
  function fromCsv(csv, departmentName, courseName="") {
    const rows=parseCsv(csv); if(rows.length<2)return [];
    const headers=rows[0].map(norm);
    const index=field=>headers.findIndex(h=>fieldAliases[field].some(a=>h===norm(a)||h.includes(norm(a))));
    const idx=Object.fromEntries(Object.keys(fieldAliases).map(f=>[f,index(f)]));
    return rows.slice(1).map(row=>{
      const get=f=>idx[f]>=0?clean(row[idx[f]]):"";
      const name=get("name"); if(!name)return null;
      return {name,email:get("email"),department:get("department")||departmentName,course:get("course")||courseName,year:get("year"),company:get("company"),title:get("title"),location:get("location"),linkedin:get("linkedin")};
    }).filter(Boolean);
  }
  function sampleRecords() { return samples.map(([name,email,department,year,company,title,location,linkedin])=>({name,email,department,year:String(year),company,title,location,linkedin})); }
  function renderNavigation(counts) {
    const nav = $("department-nav");
    const filters = $("department-filters");
    const allDepartments = [{ name: "All alumni", color: "green" }, ...config.departments];

    const allAlumniButton = `
      <button class="nav-item ${activeDepartment === "All alumni" ? "active" : ""}" data-department="All alumni">
        <span class="nav-icon">◎</span>
        <span>All alumni</span>
        <span class="nav-count">${counts["All alumni"] ?? 0}</span>
      </button>`;

    const departmentButtons = config.departments.map((department, index) => {
      const courseButtons = (department.courses || []).map(course => `
        <button class="nav-course ${activeDepartment === department.name && activeCourse === course.name ? "active" : ""}"
          data-department="${esc(department.name)}" data-course="${esc(course.name)}">
          <span class="course-nav-dot"></span>
          <span>${esc(course.name)}</span>
          <span class="nav-count">${counts[`${department.name}::${course.name}`] ?? 0}</span>
        </button>`).join("");

      return `
        <section class="department-group">
          <button class="nav-item department-item ${activeDepartment === department.name ? "active" : ""}"
            data-department="${esc(department.name)}">
            <span class="nav-icon">${icons[index % icons.length]}</span>
            <span>${esc(department.name)}</span>
            <span class="nav-count">${counts[department.name] ?? 0}</span>
          </button>
          <div class="course-nav-list">${courseButtons}
          </div>
        </section>`;
    }).join("");

    nav.innerHTML = allAlumniButton + departmentButtons;
    filters.innerHTML = allDepartments.map(department => `
      <button class="filter-chip ${activeDepartment === department.name ? "active" : ""}"
        data-department="${esc(department.name)}">${esc(department.name)}</button>`).join("");

    [...nav.querySelectorAll("button"), ...filters.querySelectorAll("button")].forEach(button => {
      button.addEventListener("click", () => {
        activeDepartment = button.dataset.department;
        activeCourse = button.dataset.course || "";
        page = 1;
        render();
      });
    });
  }
  function visibleRecords() {
    let rows = records.filter(record =>
      (activeDepartment === "All alumni" || record.department === activeDepartment) &&
      (!activeCourse || record.course === activeCourse)
    );
    const search = query.toLowerCase();

    if (search) {
      rows = rows.filter(record =>
        [record.name, record.department, record.course, record.year, record.company, record.title, record.location, record.email]
          .join(" ")
          .toLowerCase()
          .includes(search)
      );
    }

    return rows.sort((first, second) => {
      let firstValue = first[sortKey] || "";
      let secondValue = second[sortKey] || "";

      if (sortKey === "year") {
        firstValue = Number(firstValue) || 0;
        secondValue = Number(secondValue) || 0;
        return (firstValue - secondValue) * sortDirection;
      }

      return String(firstValue).localeCompare(String(secondValue), undefined, {
        numeric: true,
        sensitivity: "base"
      }) * sortDirection;
    });
  }

  function initials(name) {
    return clean(name)
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0] || "")
      .join("")
      .toUpperCase();
  }

  function safeContactHref(value) {
    const email = clean(value);
    return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ? `mailto:${email}` : "";
  }

  function recordKey(record) {
    if (record.email) return `email:${clean(record.email).toLowerCase()}`;
    return [record.name, record.department, record.course, record.year].map(clean).join("|");
  }

  function pruneSelection() {
    const currentKeys = new Set(records.map(recordKey));
    for (const key of selectedRecords) {
      if (!currentKeys.has(key)) selectedRecords.delete(key);
    }
  }

  function updateSelectionControls(rows = visibleRecords()) {
    const button = $("select-profiles-button");
    const unselectButton = $("unselect-all-button");
    const download = $("csv-download-button");
    const master = $("select-page-checkbox");

    button.textContent = selectionMode ? "Done selecting" : "Select profiles";
    button.setAttribute("aria-pressed", String(selectionMode));
    unselectButton.disabled = selectedRecords.size === 0;
    download.textContent = `Download selected (${selectedRecords.size}) CSV`;
    download.disabled = selectedRecords.size === 0;

    const start = (page - 1) * config.pageSize;
    const visible = rows.slice(start, start + config.pageSize);
    const selectedOnPage = visible.filter(record => selectedRecords.has(recordKey(record))).length;
    master.checked = visible.length > 0 && selectedOnPage === visible.length;
    master.indeterminate = selectedOnPage > 0 && selectedOnPage < visible.length;
  }

  function safeLinkedInHref(value) {
    try {
      const url = new URL(clean(value));
      return url.protocol === "https:" && (url.hostname === "linkedin.com" || url.hostname.endsWith(".linkedin.com"))
        ? url.href
        : "";
    } catch (_) {
      return "";
    }
  }

  function renderRows(rows) {
    const start = (page - 1) * config.pageSize;
    const subset = rows.slice(start, start + config.pageSize);

    $("alumni-rows").innerHTML = subset.map(record => {
      const department = config.departments.find(item => item.name === record.department) || { color: "violet" };
      const colorName = Object.prototype.hasOwnProperty.call(colors, department.color) ? department.color : "violet";
      const key = recordKey(record);
      const contactHref = safeContactHref(record.email);
      const contact = contactHref
        ? `<a class="email-link" href="${esc(contactHref)}" aria-label="Email ${esc(record.name)}">↗</a>`
        : safeLinkedInHref(record.linkedin)
          ? `<a class="email-link" href="${esc(safeLinkedInHref(record.linkedin))}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile for ${esc(record.name)}">↗</a>`
        : `<span class="location-cell">—</span>`;
      const title = record.title ? `<div class="person-title">${esc(record.title)}</div>` : "";
      const checked = selectedRecords.has(key) ? "checked" : "";

      return `
        <tr>
          <td class="selection-col">
            <input class="row-checkbox record-checkbox" type="checkbox" data-record-key="${esc(key)}" aria-label="Select ${esc(record.name)}" ${checked}>
          </td>
          <td>
            <div class="person-cell">
          <span class="person-avatar ${colorName}">${esc(initials(record.name))}</span>
              <div>
                <div class="person-name">${esc(record.name)}</div>
                ${title}
              </div>
            </div>
          </td>
          <td><span class="dept-cell"><i class="dept-mark ${colorName}"></i>${esc(record.department || "—")}</span></td>
          <td class="course-cell">${esc(record.course || "—")}</td>
          <td class="year-cell">${esc(record.year || "—")}</td>
          <td class="company-cell">${esc(record.company || "—")}</td>
          <td class="location-cell">${esc(record.location || "—")}</td>
          <td>${contact}</td>
        </tr>`;
    }).join("");

    const empty = rows.length === 0;
    $("empty-state").hidden = !empty;
    $("showing-label").textContent = empty
      ? "No alumni to display"
      : `Showing ${start + 1}–${Math.min(start + config.pageSize, rows.length)} of ${rows.length} alumni`;

    const pages = Math.max(1, Math.ceil(rows.length / config.pageSize));
    $("page-label").textContent = `${page} / ${pages}`;
    $("prev-page").disabled = page <= 1;
    $("next-page").disabled = page >= pages;
    $("filter-note").textContent = activeDepartment === "All alumni"
      ? "All departments"
      : activeCourse
        ? `${activeDepartment} · ${activeCourse}`
        : activeDepartment;
    updateSelectionControls(rows);
  }
  function render() {
    const counts={"All alumni":records.length}; config.departments.forEach(d=>{counts[d.name]=records.filter(r=>r.department===d.name).length;(d.courses||[]).forEach(c=>counts[`${d.name}::${c.name}`]=records.filter(r=>r.department===d.name&&r.course===c.name).length);});
    renderNavigation(counts);
    const rows=visibleRecords(); renderRows(rows);
  }
  async function loadData(manual=false) {
    if(refreshing)return;
    refreshing=true;
    const invalidFeeds=[];
    const feeds=config.departments.flatMap(d=>{
      try {
        const courseFeeds=(d.courses||[]).filter(c=>String(c.gid??"")!=="").map(c=>({department:d.name,course:c.name,url:sheetCsvUrl(d.spreadsheetUrl,c.gid)}));
        if(courseFeeds.length)return courseFeeds;
        return d.spreadsheetUrl?[{department:d.name,url:sheetCsvUrl(d.spreadsheetUrl)}]:[];
      } catch(error) {
        invalidFeeds.push({rows:[],department:d.name,error:error.message||"Invalid sheet URL"});
        return [];
      }
    });
    const missingCourses=config.departments.flatMap(d=>(d.courses||[]).filter(c=>String(c.gid??"")==="").map(c=>`${d.name} · ${c.name}`));
    if(!feeds.length&&!invalidFeeds.length){records=sampleRecords();pruneSelection();setStatus("demo");render();refreshing=false;if(manual)showToast("Demo directory refreshed");return;}
    setStatus("loading");
    const results=invalidFeeds.concat(await Promise.all(feeds.map(async d=>{
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),12000);
      try{
        const res=await fetch(d.url,{cache:"no-store",signal:controller.signal});
        if(!res.ok)throw Error(`HTTP ${res.status}`);
        const text=await readCsvResponse(res),parsed=fromCsv(text,d.department,d.course||"");
        if(!parsed.length)throw Error("No alumni rows found. Check that the tab has a Name column and at least one data row.");
        return {rows:parsed,department:d.department,error:null};
      }catch(err){
        const message=err.name==="AbortError"?"Request timed out after 12 seconds (check the published link and internet connection)":err.message||"Feed could not be fetched";
        console.warn(`Could not load ${d.course?`${d.department} · ${d.course}`:d.department} sheet:`,err);
        return {rows:[],department:d.course?`${d.department} · ${d.course}`:d.department,error:message};
      }finally{clearTimeout(timeout);}
    })));
    records=results.flatMap(result=>result.rows);
    pruneSelection();
    const errors=results.filter(result=>result.error);
    if(!records.length){setStatus("error");}
    else if(errors.length||missingCourses.length){setStatus("partial");}
    else setStatus("connected");
    render();
    if(records.length&&errors.length<feeds.length){
      lastSheetUpdate=new Date().toLocaleString([], {dateStyle:"medium",timeStyle:"short"});
      $("last-updated").textContent=lastSheetUpdate;
    }
    const notices=[];
    if(errors.length)notices.push(`Some Google Sheets feeds could not be loaded: ${errors.map(e=>`${e.department}: ${e.error}`).join(" · ")}.`);
    if(missingCourses.length)notices.push(`Course tabs still need their gid in config.js: ${missingCourses.join(", ")}. Select each course tab in Google Sheets and copy the number after gid= from the address bar.`);
    if(notices.length){$("feed-error").hidden=false;$("feed-error").textContent=notices.join(" ");}else{$("feed-error").hidden=true;}
    if(manual)showToast(errors.length||missingCourses.length?"Some course tabs still need setup":"Directory refreshed");
    refreshing=false;
  }
  function setStatus(state){
    const status=$("directory-status");
    status.className="status-value";
    if(state==="connected"){status.classList.add("connected");status.textContent="Live sheet data";}
    else if(state==="partial"){status.classList.add("partial");status.textContent="Partially connected";}
    else if(state==="loading"){status.textContent="Checking sheet data…";}
    else if(state==="error"){status.textContent="Sheets unavailable · no live data";}
    else{status.textContent="Demo data";}
  }
  function showToast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2400);}

  function csvValue(value) {
    let text = clean(value);
    if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadSelectedCsv() {
    const selected = records.filter(record => selectedRecords.has(recordKey(record)));
    if (!selected.length) return;

    const columns = [
      ["Name", "name"],
      ["Email", "email"],
      ["Department", "department"],
      ["Course", "course"],
      ["Graduation Year", "year"],
      ["Company", "company"],
      ["Job Title", "title"],
      ["Location", "location"],
      ["LinkedIn", "linkedin"]
    ];
    const csv = [
      columns.map(([label]) => csvValue(label)).join(","),
      ...selected.map(record => columns.map(([, key]) => csvValue(record[key])).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `christ-alumni-selected-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $("search-input").addEventListener("input",e=>{query=e.target.value;page=1;render();});
  $("sort-select").addEventListener("change",e=>{const [key,dir]=e.target.value.split("-");sortKey=key;sortDirection=dir==="desc"?-1:1;page=1;render();});
  document.querySelectorAll("thead th button[data-sort]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.sort;if(sortKey===key)sortDirection*=-1;else{sortKey=key;sortDirection=1;}page=1;render();}));
  $("prev-page").addEventListener("click",()=>{if(page>1){page--;render();}});
  $("next-page").addEventListener("click",()=>{page++;render();});
  $("clear-filters").addEventListener("click",()=>{query="";activeDepartment="All alumni";activeCourse="";$("search-input").value="";page=1;render();});
  $("refresh-button").addEventListener("click",()=>loadData(true));
  $("select-profiles-button").addEventListener("click", () => {
    selectionMode = !selectionMode;
    document.body.classList.toggle("selection-mode", selectionMode);
    updateSelectionControls();
  });
  $("unselect-all-button").addEventListener("click", () => {
    selectedRecords.clear();
    renderRows(visibleRecords());
  });
  $("csv-download-button").addEventListener("click", downloadSelectedCsv);
  $("alumni-rows").addEventListener("change", event => {
    const checkbox = event.target.closest(".record-checkbox");
    if (!checkbox) return;

    const key = checkbox.dataset.recordKey;
    if (checkbox.checked) selectedRecords.add(key);
    else selectedRecords.delete(key);
    updateSelectionControls();
  });
  $("select-page-checkbox").addEventListener("change", event => {
    const rows = visibleRecords();
    const start = (page - 1) * config.pageSize;

    rows.slice(start, start + config.pageSize).forEach(record => {
      const key = recordKey(record);
      if (event.target.checked) selectedRecords.add(key);
      else selectedRecords.delete(key);
    });
    renderRows(rows);
  });
  $("setup-button").addEventListener("click",()=>$("setup-dialog").showModal());
  $("mobile-menu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("sort-select").addEventListener("change",()=>{const v=$("sort-select").value.split("-");sortKey=v[0];sortDirection=v[1]==="desc"?-1:1;render();});
  document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("search-input").focus();}});
  loadData(); setInterval(()=>loadData(false),Math.max(5000,config.refreshIntervalMs||10000));
})();
