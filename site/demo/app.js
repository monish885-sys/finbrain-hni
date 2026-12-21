const DISCLAIMER =
  "CAPSTONE is an observation and orchestration layer. It does not hold money, execute trades, sell products for commission, or provide binding legal or tax advice. Consult your CA or lawyer for filings and contested positions.";

const state = {
  authed: localStorage.getItem("capstone_pages_auth") === "1",
  portal: localStorage.getItem("capstone_pages_portal") || "",
  view: "dashboard",
  data: null,
  messages: [],
};

const inr = (n) => {
  const abs = Math.abs(Number(n) || 0);
  if (abs >= 1e7) return `₹${(abs / 1e7).toFixed(1)} Cr`;
  if (abs >= 1e5) return `₹${(abs / 1e5).toFixed(1)}L`;
  return `₹${abs.toLocaleString("en-IN")}`;
};

async function loadData() {
  const files = ["family", "holdings", "firewall", "action-cards", "architect-responses", "day-plan"];
  const entries = await Promise.all(
    files.map(async (name) => [name, await fetch(`./data/${name}.json`).then((r) => r.json())]),
  );
  state.data = Object.fromEntries(entries);
  const savedCards = localStorage.getItem("capstone_pages_cards");
  if (savedCards) state.data["action-cards"] = JSON.parse(savedCards);
  const savedPlan = localStorage.getItem("capstone_pages_plan");
  if (savedPlan) state.data["day-plan"] = JSON.parse(savedPlan);
}

function saveCards() {
  localStorage.setItem("capstone_pages_cards", JSON.stringify(state.data["action-cards"]));
}
function savePlan() {
  localStorage.setItem("capstone_pages_plan", JSON.stringify(state.data["day-plan"]));
}

function setView(view) {
  state.view = view;
  render();
}

function loginView() {
  return `
    <div class="login">
      <form class="card" id="login-form">
        <p class="gold">Private demo · Third Review</p>
        <h1>CAPSTONE</h1>
        <p class="muted">Working presentation demo. Password <strong class="gold">capstone2026</strong></p>
        <label>Access code</label>
        <input id="password" type="password" placeholder="Enter demo password" />
        <button class="btn" type="submit">Enter demo</button>
        <p class="disclaimer">${DISCLAIMER}</p>
        <p class="disclaimer"><a href="../slides.html">Back to slides</a> · <a href="../index.html">Review home</a></p>
      </form>
    </div>`;
}

function portalsView() {
  const portals = [
    ["owner", "Owner Portal", "Full family command view"],
    ["family", "Family Portal", "Consent-scoped family view"],
    ["ca", "CA Portal", "Tax advisor workspace"],
    ["investor", "Investor Portal", "CIO allocation view"],
    ["rm", "RM Portal", "HDFC slice only"],
    ["successor", "Successor Portal", "Vault playbook"],
  ];
  return `
    <div class="login" style="display:block;padding:40px">
      <p class="gold">Advisor Mesh · Demo</p>
      <h1>Choose your portal</h1>
      <p class="muted" style="margin-bottom:18px">Same family, permissioned views.</p>
      <div class="grid g3">
        ${portals.map(([id, title, desc]) => `
          <button class="card" data-portal="${id}" style="text-align:left;cursor:pointer;color:inherit">
            <h3>${title}</h3><p class="muted">${desc}</p>
          </button>`).join("")}
      </div>
    </div>`;
}

function navItems() {
  if (state.portal === "ca") {
    return [
      ["dashboard", "Clients"],
      ["desk", "Fin Desk"],
      ["firewall", "Tax Firewall"],
      ["actions", "Action Cards"],
      ["architect", "ARCHITECT"],
    ];
  }
  return [
    ["dashboard", "Daily Glance"],
    ["wealth", "God Mode"],
    ["firewall", "Tax Firewall"],
    ["actions", "Action Cards"],
    ["desk", "Fin Desk"],
    ["architect", "ARCHITECT"],
  ];
}

function layout(content) {
  return `
    <div class="shell">
      <aside class="side">
        <div class="brand">CAPSTONE</div>
        <p class="muted" style="margin-bottom:14px">${state.portal.toUpperCase()} portal</p>
        <nav class="nav">
          ${navItems().map(([id, label]) => `<a href="#" data-view="${id}" class="${state.view === id ? "active" : ""}">${label}</a>`).join("")}
        </nav>
        <p class="disclaimer"><a href="#" id="switch">Switch portal</a><br/><a href="#" id="logout">Sign out</a></p>
      </aside>
      <main class="main">
        <div class="topbar"><span>Kapoor Family · demo fixtures</span><span>Instructions only</span></div>
        ${content}
        <p class="disclaimer">${DISCLAIMER}</p>
      </main>
    </div>`;
}

function dashboardView() {
  const f = state.data.family;
  const fw = state.data.firewall.status;
  const pending = state.data["action-cards"].filter((c) => c.status === "pending");
  return layout(`
    <p class="gold">Daily Glance</p>
    <h1>Family Net Worth</h1>
    <div class="grid g4" style="margin:18px 0">
      <div class="card"><p class="muted">Family net worth</p><div class="stat">${inr(f.total_net_worth_inr)}</div></div>
      <div class="card"><p class="muted">Tax saved YTD</p><div class="stat">${inr(f.tax_saved_ytd_inr)}</div></div>
      <div class="card"><p class="muted">Firewall</p><div class="stat">${fw.needs_attention} alerts</div></div>
      <div class="card"><p class="muted">Action Cards</p><div class="stat">${pending.length} pending</div></div>
    </div>
    <div class="card">
      <h3>Needs attention</h3>
      ${pending.slice(0, 4).map((c) => `<p style="margin-top:8px">${c.title} · ${c.subtitle}</p>`).join("")}
    </div>`);
}

function wealthView() {
  const f = state.data.family;
  const holdings = state.portal === "rm"
    ? state.data.holdings.filter((h) => /hdfc/i.test(h.custodian))
    : state.data.holdings;
  return layout(`
    <p class="gold">God Mode</p>
    <h1>Family Wealth Dashboard</h1>
    <div class="grid g4" style="margin:18px 0">
      <div class="card"><p class="muted">Net worth</p><div class="stat">${inr(f.total_net_worth_inr)}</div></div>
      <div class="card"><p class="muted">Entities</p><div class="stat">${f.entity_count}</div></div>
      <div class="card"><p class="muted">Held-away</p><div class="stat">${f.held_away_pct}%</div></div>
      <div class="card"><p class="muted">Holdings shown</p><div class="stat">${holdings.length}</div></div>
    </div>
    <div class="card">
      <table>
        <thead><tr><th>Asset</th><th>Custodian</th><th>Value</th></tr></thead>
        <tbody>
          ${holdings.map((h) => `<tr><td>${h.symbol} · ${h.name}</td><td>${h.custodian}</td><td>${inr(h.current_value_inr)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>`);
}

function firewallView() {
  const fw = state.data.firewall;
  return layout(`
    <p class="gold">Tax Firewall</p>
    <h1>AIS Reconciliation</h1>
    <div class="grid g4" style="margin:18px 0">
      <div class="card"><p class="muted">AIS entries</p><div class="stat">${fw.status.ais_entries_checked}</div></div>
      <div class="card"><p class="muted">Matched</p><div class="stat">${fw.status.matched}</div></div>
      <div class="card"><p class="muted">Needs attention</p><div class="stat">${fw.status.needs_attention}</div></div>
      <div class="card"><p class="muted">Status</p><div class="stat">Review</div></div>
    </div>
    <div class="card">
      ${fw.mismatches.map((m) => `
        <div style="padding:10px 0;border-bottom:1px solid var(--line)">
          <span class="chip ${m.severity === "critical" ? "crit" : "warn"}">${m.severity}</span>
          <strong> ${m.title}</strong>
          <p class="muted">${m.description}</p>
          <p class="gold">${m.suggested_fix}</p>
        </div>`).join("")}
    </div>`);
}

function actionsView() {
  const cards = state.data["action-cards"];
  return layout(`
    <p class="gold">Action Cards</p>
    <h1>What to Do Today</h1>
    <p class="muted" style="margin-bottom:14px">Instructions for you or your CA. CAPSTONE never executes.</p>
    ${cards.map((c) => `
      <div class="card" style="margin-bottom:10px">
        <span class="chip">${c.type}</span> <span class="chip">${c.status}</span>
        <h3 style="margin-top:8px">${c.title}</h3>
        <p class="muted">${c.subtitle}</p>
        <p style="margin-top:8px">${c.details || ""}</p>
        ${c.status === "pending" ? `<button class="btn gold" data-done="${c.id}" style="margin-top:10px">Mark done</button>` : ""}
      </div>`).join("")}`);
}

function architectView() {
  const prompts = state.data["architect-responses"].suggested_prompts;
  return layout(`
    <p class="gold">ARCHITECT · Fin</p>
    <h1>AI Wealth Copilot</h1>
    <div class="grid g2">
      <div class="card">
        ${state.messages.map((m) => `<div class="msg ${m.role}">${m.text}</div>`).join("") || `<p class="muted">Ask a cited tax question.</p>`}
        <div style="display:flex;gap:8px;margin-top:12px">
          <input id="ask" placeholder="Can I gift ₹50L to my HUF?" />
          <button class="btn" id="send">Ask</button>
        </div>
      </div>
      <div class="card">
        <h3>Suggested prompts</h3>
        ${prompts.map((p) => `<button class="btn ghost" data-prompt="${p}" style="display:block;width:100%;margin-top:8px;text-align:left">${p}</button>`).join("")}
      </div>
    </div>`);
}

function deskView() {
  const plan = state.data["day-plan"];
  const isCa = state.portal === "ca";
  return layout(`
    <p class="gold">Fin operating desk</p>
    <h1>Day Plan</h1>
    <p class="muted">${isCa ? "CA reviews first. Nothing executes here." : "HNI approves only CA-cleared items."}</p>
    <div class="grid g3" style="margin:18px 0">
      <div class="card"><p class="muted">Status</p><div class="stat" style="font-size:22px">${plan.status.replaceAll("_", " ")}</div></div>
      <div class="card"><p class="muted">Items</p><div class="stat">${plan.items.length}</div></div>
      <div class="card"><p class="muted">Cleared</p><div class="stat">${plan.items.filter((i) => i.status === "hni_approved").length}</div></div>
    </div>
    ${plan.items.map((item) => {
      const canCa = isCa && item.status === "proposed";
      const canHni = !isCa && (item.status === "ca_approved" || item.status === "ca_edited");
      return `<div class="card" style="margin-bottom:10px">
        <span class="chip">${item.category}</span> <span class="chip">${item.status}</span>
        <h3 style="margin-top:8px">${item.title}</h3>
        <p class="muted">${item.details}</p>
        <p class="gold">${(item.required_citations || []).join(" · ")}</p>
        ${canCa ? `<button class="btn" data-ca="${item.id}">CA approve</button> <button class="btn ghost" data-reject="${item.id}">Reject</button>` : ""}
        ${canHni ? `<button class="btn" data-hni="${item.id}">Approve as Action Card</button>` : ""}
        ${item.status === "hni_approved" ? `<p class="gold" style="margin-top:8px">Action Card ready. Execute outside CAPSTONE.</p>` : ""}
      </div>`;
    }).join("")}
    <button class="btn ghost" id="reset-plan">Reset Day Plan</button>`);
}

function currentView() {
  if (!state.authed) return loginView();
  if (!state.portal) return portalsView();
  if (state.view === "wealth") return wealthView();
  if (state.view === "firewall") return firewallView();
  if (state.view === "actions") return actionsView();
  if (state.view === "architect") return architectView();
  if (state.view === "desk") return deskView();
  return dashboardView();
}

function ask(query) {
  const pack = state.data["architect-responses"].responses[query];
  state.messages.push({ role: "user", text: query });
  if (pack) {
    const cites = (pack.citations || []).map((c) => `${c.source} · ${c.section}`).join("<br/>");
    state.messages.push({
      role: "bot",
      text: `${pack.answer.replaceAll("\n", "<br/>")}<br/><br/><span class="gold">Citations</span><br/>${cites}<br/><br/>Consult your CA for filings and contested positions.`,
    });
  } else {
    state.messages.push({
      role: "bot",
      text: "I can help with tax, portfolio, and compliance questions grounded in the Kapoor demo. For anything complex, consult your CA.",
    });
  }
  render();
}

function updatePlanStatus() {
  const items = state.data["day-plan"].items;
  if (items.some((i) => i.status === "proposed")) state.data["day-plan"].status = "awaiting_ca";
  else if (items.some((i) => i.status === "ca_approved")) state.data["day-plan"].status = "awaiting_hni";
  else state.data["day-plan"].status = "closed";
}

function render() {
  document.getElementById("app").innerHTML = currentView();
  bind();
}

function bind() {
  const form = document.getElementById("login-form");
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      if (document.getElementById("password").value === "capstone2026") {
        state.authed = true;
        localStorage.setItem("capstone_pages_auth", "1");
        render();
      } else {
        alert("Invalid demo password");
      }
    };
  }
  document.querySelectorAll("[data-portal]").forEach((btn) => {
    btn.onclick = () => {
      state.portal = btn.getAttribute("data-portal");
      localStorage.setItem("capstone_pages_portal", state.portal);
      state.view = state.portal === "ca" ? "desk" : "dashboard";
      render();
    };
  });
  document.querySelectorAll("[data-view]").forEach((a) => {
    a.onclick = (e) => {
      e.preventDefault();
      setView(a.getAttribute("data-view"));
    };
  });
  const logout = document.getElementById("logout");
  if (logout) logout.onclick = (e) => {
    e.preventDefault();
    localStorage.removeItem("capstone_pages_auth");
    localStorage.removeItem("capstone_pages_portal");
    state.authed = false;
    state.portal = "";
    render();
  };
  const sw = document.getElementById("switch");
  if (sw) sw.onclick = (e) => {
    e.preventDefault();
    state.portal = "";
    localStorage.removeItem("capstone_pages_portal");
    render();
  };
  document.querySelectorAll("[data-done]").forEach((btn) => {
    btn.onclick = () => {
      const card = state.data["action-cards"].find((c) => c.id === btn.getAttribute("data-done"));
      if (card) card.status = "done";
      saveCards();
      render();
    };
  });
  document.querySelectorAll("[data-prompt]").forEach((btn) => {
    btn.onclick = () => ask(btn.getAttribute("data-prompt"));
  });
  const send = document.getElementById("send");
  if (send) send.onclick = () => ask(document.getElementById("ask").value.trim());
  document.querySelectorAll("[data-ca]").forEach((btn) => {
    btn.onclick = () => {
      const item = state.data["day-plan"].items.find((i) => i.id === btn.getAttribute("data-ca"));
      if (item) item.status = "ca_approved";
      updatePlanStatus();
      savePlan();
      render();
    };
  });
  document.querySelectorAll("[data-reject]").forEach((btn) => {
    btn.onclick = () => {
      const item = state.data["day-plan"].items.find((i) => i.id === btn.getAttribute("data-reject"));
      if (item) item.status = "ca_rejected";
      updatePlanStatus();
      savePlan();
      render();
    };
  });
  document.querySelectorAll("[data-hni]").forEach((btn) => {
    btn.onclick = () => {
      const item = state.data["day-plan"].items.find((i) => i.id === btn.getAttribute("data-hni"));
      if (item) item.status = "hni_approved";
      updatePlanStatus();
      savePlan();
      render();
    };
  });
  const reset = document.getElementById("reset-plan");
  if (reset) reset.onclick = async () => {
    state.data["day-plan"] = await fetch("./data/day-plan.json").then((r) => r.json());
    savePlan();
    render();
  };
}

loadData().then(render).catch((err) => {
  document.getElementById("app").innerHTML = `<div class="login"><div class="card">Could not load demo data: ${err}</div></div>`;
});
