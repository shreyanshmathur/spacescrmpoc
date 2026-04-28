/* global ChatModule */
'use strict';

const ChatModule = (() => {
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

  function sendMessage(text) {
    if (!text.trim()) return;
    appendUserMsg(text);
    document.getElementById('chatInput').value = '';
    context.lastQuery = text;

    // Typing indicator
    const typingId = appendTyping();

    setTimeout(()=>{
      removeTyping(typingId);

      // Parse → Plan → Explain
      const parsed  = NLU_PARSER.parse(text);
      const result  = NLU_PLANNER.plan(parsed);
      const explanation = NLU_EXPLAINER.explain(parsed, result);

      // Handle follow-up context
      if (/last month|prior|compare|vs\.|versus/i.test(text) && context.lastResult) {
        // Rerun with prior period
        const prior = { ...context.lastResult, filters:{ ...(context.lastResult.filters||{}), period:'l3m' } };
        const pe = NLU_EXPLAINER.explain(parsed, prior);
        explanation.summary = `Comparing to prior period: ${pe.summary}`;
      }

      context.lastResult = result;
      appendAIAnswer(result.title, explanation);

    }, 700 + Math.random()*400);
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
            ${suggestions.map(s=>`<button class="chip" style="font-size:11px" onclick="ChatModule.send(${JSON.stringify(s)})">${escHtml(s)}</button>`).join('')}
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
              <button class="chip" style="white-space:nowrap;font-size:11px" onclick="ChatModule.send(${JSON.stringify(c)})">${escHtml(c)}</button>`).join('')}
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
                <button onclick="ChatModule.send(${JSON.stringify(c)})"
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
