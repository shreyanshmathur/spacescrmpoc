/* global ChatModule */
'use strict';

const ChatModule = (() => {
  // llama-3.3-70b-versatile was retired by Groq in Aug 2026
  const GROQ_MODEL = 'openai/gpt-oss-120b';
  // In production (Netlify) the key lives in an env var consumed by the proxy function.
  // For local dev, drop your key in scripts/config.js (gitignored) as window.SPACES_CONFIG.groqApiKey
  // and the request goes directly to Groq instead.
  const GROQ_ENDPOINT = () => {
    const localKey = (window.SPACES_CONFIG || {}).groqApiKey;
    return localKey
      ? { url: 'https://api.groq.com/openai/v1/chat/completions', key: localKey }
      : { url: '/.netlify/functions/groq-proxy', key: null };
  };

  const SYSTEM_PROMPT = `You are SPACES Intelligence Copilot, an AI assistant for SPACES — a premium Indian home furnishings retail brand. SPACES has 18 physical stores across Mumbai, Delhi, Bengaluru, Pune, Hyderabad, and Chennai, plus 2 online channels. Products span 6 categories: Bath, Bed, Mattress, Rugs, Gifting, and Cushions & Throws.

You interpret live OLAP data and deliver concise, actionable retail insights to store managers and planners.

Guidelines:
- Use Indian currency formatting: ₹, L (Lakhs = 100,000), Cr (Crores = 10,000,000)
- Be specific — reference store names, SKU names, or categories from the data
- Keep your response to 2–4 sentences maximum
- Always close with one concrete recommended action
- Only reference numbers that appear in the data provided; do not invent figures`;

  function serializeResult(result) {
    const lines = [];
    if (result.data) {
      const d = result.data;
      if (d.revenue     !== undefined) lines.push(`Revenue: ₹${(d.revenue/100000).toFixed(1)}L  (Δ ${d.revenue_delta!=null?d.revenue_delta.toFixed(1):'—'}%)`);
      if (d.units       !== undefined) lines.push(`Units: ${d.units}  (Δ ${d.units_delta!=null?d.units_delta.toFixed(1):'—'}%)`);
      if (d.margin_pct  !== undefined) lines.push(`Gross Margin: ${d.margin_pct.toFixed(1)}%`);
      if (d.stockout_rate!==undefined) lines.push(`Stockout Rate: ${d.stockout_rate.toFixed(1)}%`);
      if (d.avg_wos     !== undefined) lines.push(`Avg Weeks of Stock: ${d.avg_wos}w`);
    }
    if (result.rows && result.rows.length) {
      result.rows.slice(0, 8).forEach((r, i) => {
        if (r.store && r.revenue !== undefined) {
          lines.push(`${i+1}. ${r.store.name} (${r.store.city}): ₹${(r.revenue/100000).toFixed(1)}L | Margin ${r.margin_pct.toFixed(1)}% | WoS ${r.wos}w`);
        } else if (r.product && r.wos !== undefined) {
          lines.push(`${i+1}. ${r.product.name} @ ${r.store?.name}: ${r.wos}w stock | Reorder ${r.qty} units | Uplift ₹${(r.revenue_uplift/1000).toFixed(0)}K`);
        } else if (r.category && r.revenue !== undefined) {
          lines.push(`${i+1}. ${r.category}: ₹${(r.revenue/100000).toFixed(1)}L | Margin ${r.margin_pct.toFixed(1)}%`);
        } else if (r.promo) {
          lines.push(`${i+1}. ${r.promo.name}: ₹${(r.promo_revenue/100000).toFixed(1)}L revenue | Margin dilution ${r.margin_dilution.toFixed(1)}pp`);
        } else if (r.product && r.revenue !== undefined) {
          lines.push(`${i+1}. ${r.product.name}: ₹${(r.revenue/100000).toFixed(1)}L | Margin ${r.margin_pct.toFixed(1)}%`);
        } else if (r.from_store && r.to_store) {
          lines.push(`${i+1}. Transfer ${r.product?.name}: ${r.from_store.name} → ${r.to_store.name} | ${r.qty} units | Est uplift ₹${(r.uplift_est/1000).toFixed(0)}K`);
        }
      });
    }
    if (result.product && result.store && result.rows?.length) {
      lines.push(`8-week demand forecast for ${result.product.name} @ ${result.store.name}`);
      result.rows.forEach(r => lines.push(`  Week ${r.week}: ${r.forecast} units (range ${r.lower}–${r.upper})`));
    }
    return lines.length ? lines.join('\n') : 'No data available for current filters.';
  }

  async function callGroq(userQuery, olapResult) {
    const { url, key } = GROQ_ENDPOINT();
    const userMessage = `User question: "${userQuery}"\n\nOLAP data (${olapResult.title}):\n${serializeResult(olapResult)}\n\nProvide a concise insight and recommendation based on this data.`;
    const headers = { 'Content-Type': 'application/json' };
    if (key) headers['Authorization'] = `Bearer ${key}`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user',   content: userMessage },
        ],
        max_tokens: 900,
        reasoning_effort: 'low',
        temperature: 0.35,
      }),
    });
    if (!res.ok) throw new Error(`Groq ${res.status}`);
    const json = await res.json();
    return json.choices[0]?.message?.content?.trim() || null;
  }

  let history = [];
  let context = {};

  const QUICK_CHIPS = [
    'Which stores sell bath towels best?',
    'Which SKUs should be replenished in Mumbai?',
    'Show slow movers by city',
    'Which promotions hurt margin?',
    'Top 10 profit uplift opportunities',
    'Why are mattress sales down?',
    'Category performance overview',
    'Show inventory stockout risks',
  ];

  const GREETING = `Hello! I'm your SPACES Intelligence Copilot. I can answer questions about store performance, SKU health, inventory, forecasts, and give you actionable recommendations — all grounded in live OLAP data.\n\nTry asking one of the suggested questions below, or type your own.`;

  async function sendMessage(text) {
    if (!text.trim()) return;
    appendUserMsg(text);
    const inputEl = document.getElementById('chatInput');
    if (inputEl) inputEl.value = '';
    context.lastQuery = text;

    const typingId = appendTyping();

    // OLAP pipeline always runs (provides structured tables/charts)
    const parsed      = NLU_PARSER.parse(text);
    const result      = NLU_PLANNER.plan(parsed);
    const explanation = NLU_EXPLAINER.explain(parsed, result);

    // Groq generates the natural-language summary on top of OLAP data
    try {
      const aiSummary = await callGroq(text, result);
      // The chat bubble renders plain text, so drop markdown emphasis the model adds
      if (aiSummary) explanation.summary = aiSummary.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '');
    } catch (err) {
      console.warn('Groq unavailable, using fallback summary:', err.message);
    }

    removeTyping(typingId);
    context.lastResult = result;
    appendAIAnswer(result.title, explanation);
  }

  function appendUserMsg(text) {
    const chatBody = document.getElementById('chatBody');
    if (!chatBody) return;
    const div = document.createElement('div');
    div.className = 'chat-msg user';
    div.innerHTML = `
      <div class="chat-avatar user">MN</div>
      <div class="chat-bubble">${escHtml(text)}</div>`;
    chatBody.appendChild(div);
    scrollChat();
    history.push({ role:'user', text });
  }

  function appendTyping() {
    const chatBody = document.getElementById('chatBody');
    if (!chatBody) return null;
    const id = 'typing_' + Date.now();
    const div = document.createElement('div');
    div.id = id;
    div.className = 'chat-msg ai';
    div.innerHTML = `
      <div class="chat-avatar ai">S</div>
      <div class="chat-bubble" style="padding:12px 16px">
        <span style="display:inline-flex;gap:5px;align-items:center">
          <span class="typing-dot" style="width:6px;height:6px;background:var(--c-blush);border-radius:50%;animation:pulse-dot 1s ease-in-out infinite"></span>
          <span class="typing-dot" style="width:6px;height:6px;background:var(--c-blush);border-radius:50%;animation:pulse-dot 1s ease-in-out .2s infinite"></span>
          <span class="typing-dot" style="width:6px;height:6px;background:var(--c-blush);border-radius:50%;animation:pulse-dot 1s ease-in-out .4s infinite"></span>
        </span>
      </div>`;
    chatBody.appendChild(div);
    scrollChat();
    return id;
  }

  function removeTyping(id) {
    if (id) document.getElementById(id)?.remove();
  }

  function appendAIAnswer(title, explanation) {
    const chatBody = document.getElementById('chatBody');
    if (!chatBody) return;
    const suggestions = explanation.suggestions || [];

    const div = document.createElement('div');
    div.className = 'chat-msg ai';
    div.innerHTML = `
      <div class="chat-avatar ai">S</div>
      <div style="flex:1;max-width:90%">
        <div class="chat-bubble" style="margin-bottom:8px">${escHtml(explanation.summary)}</div>
        <div class="chat-answer-card" style="max-width:100%">
          <div class="chat-answer-header">📊 ${escHtml(title)}</div>
          <div class="chat-answer-body">${explanation.content}</div>
          ${explanation.audit}
        </div>
        ${suggestions.length?`
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
            ${suggestions.map(s=>`<button class="chip" style="font-size:11px" onclick='ChatModule.send(${JSON.stringify(s)})'>${escHtml(s)}</button>`).join('')}
          </div>`:''
        }
      </div>`;
    chatBody.appendChild(div);
    scrollChat();
    history.push({ role:'ai', text: explanation.summary });
  }

  function scrollChat() {
    const body = document.getElementById('chatBody');
    if (body) body.scrollTop = body.scrollHeight;
  }

  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function render(container) {
    history = [];
    context = {};

    container.innerHTML = `
      <div class="module-header">
        <div class="module-title-group">
          <h1 class="module-title">Chat Copilot</h1>
          <p class="module-subtitle">Ask any retail analytics question in plain English</p>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 300px;gap:var(--sp-2);height:calc(100vh - 180px)">

        <!-- Chat Panel -->
        <div class="card" style="display:flex;flex-direction:column;padding:0;overflow:hidden">

          <!-- Chat Body -->
          <div id="chatBody" style="flex:1;overflow-y:auto;padding:var(--sp-3);display:flex;flex-direction:column;gap:var(--sp-1)">
            <!-- Greeting -->
            <div class="chat-msg ai">
              <div class="chat-avatar ai">S</div>
              <div class="chat-bubble">${GREETING.replace(/\n/g,'<br>')}</div>
            </div>
          </div>

          <!-- Quick Chips -->
          <div style="padding:10px var(--sp-3);border-top:1px solid var(--c-border);display:flex;gap:6px;overflow-x:auto;flex-wrap:nowrap">
            ${QUICK_CHIPS.slice(0,5).map(c=>`
              <button class="chip" style="white-space:nowrap;font-size:11px" onclick='ChatModule.send(${JSON.stringify(c)})'>${escHtml(c)}</button>`).join('')}
          </div>

          <!-- Input -->
          <div style="padding:var(--sp-2) var(--sp-3);border-top:1px solid var(--c-border);display:flex;gap:var(--sp-1);align-items:center">
            <input id="chatInput" class="chat-input" type="text"
              placeholder="Ask a question about sales, inventory, or recommendations…"
              style="flex:1;padding:10px 14px;border:1px solid var(--c-border);border-radius:var(--r-full);font-size:var(--text-sm);font-family:inherit;color:var(--c-text);background:var(--c-surface2);outline:none;transition:border .15s"
              onkeydown="if(event.key==='Enter')ChatModule.send(this.value)"
              onfocus="this.style.borderColor='var(--c-blush)'"
              onblur="this.style.borderColor='var(--c-border)'"
            />
            <button class="btn btn-primary" onclick="ChatModule.send(document.getElementById('chatInput').value)" style="border-radius:var(--r-full);padding:10px 20px">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10l14-7-7 14V11L3 10z"/></svg>
              Send
            </button>
          </div>
        </div>

        <!-- Sidebar Panel -->
        <div style="display:flex;flex-direction:column;gap:var(--sp-2)">
          <!-- Example Prompts -->
          <div class="card" style="flex:1;overflow-y:auto">
            <div class="card-header"><span class="card-title">Suggested Questions</span></div>
            <div style="display:flex;flex-direction:column;gap:4px;margin-top:4px">
              ${QUICK_CHIPS.map((c,i)=>`
                <button onclick='ChatModule.send(${JSON.stringify(c)})'
                  style="text-align:left;padding:8px 10px;border-radius:var(--r-md);font-size:var(--text-xs);font-weight:500;color:var(--c-text2);background:var(--c-surface2);border:1px solid var(--c-border);cursor:pointer;transition:all .15s;line-height:1.45"
                  onmouseover="this.style.background='var(--c-blush-lt)';this.style.color='var(--c-blush-dk)'"
                  onmouseout="this.style.background='var(--c-surface2)';this.style.color='var(--c-text2)'">
                  ${i+1}. ${escHtml(c)}
                </button>`).join('')}
            </div>
          </div>

          <!-- Audit/Explainability Info -->
          <div class="card">
            <div class="card-header"><span class="card-title">How it works</span></div>
            <p class="text-sm text-mute" style="line-height:1.6">Every answer is grounded in the OLAP cube — not generated text. Filters, metrics, and time periods used in each answer are shown in the audit trail below each response.</p>
          </div>
        </div>
      </div>
    `;
  }

  function send(text) { sendMessage(text); }

  return { render, send };
})();
