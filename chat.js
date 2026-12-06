// Home page chat: streams answers from the assistant Worker (OpenAI-style SSE).
(function () {
  var CHAT_API = 'https://api.cybernaskar.com/api/chat';
  var messagesEl = document.getElementById('chat-messages');
  var formEl = document.getElementById('chat-form');
  var inputEl = document.getElementById('chat-input');
  var promptsEl = document.getElementById('chat-prompts');
  var expandBtn = document.getElementById('chat-expand');
  var chatSection = document.getElementById('chat');
  if (!messagesEl || !formEl || !inputEl) return;
  var sendBtn = formEl.querySelector('.chat-send');

  // Questions hiring managers ask first. "fill" puts text in the box instead of sending.
  var PROMPTS = [
    { text: 'What AI has he shipped to production?' },
    { text: 'Walk me through the AI commerce agent he built' },
    { text: 'How does the commerce agent keep LLM-written checkout code safe?' },
    { text: 'Walk me through the AI support agent he built' },
    { text: 'What results did his AI work deliver?' },
    { text: 'How does he test and secure AI agents?' },
    { text: 'What AI projects has he built on his own?' },
    { text: 'Is he a fit for our AI role? (paste the job description)', fill: 'Is Cyber a fit for this AI role?\n\n' }
  ];

  // Must match the Worker: MAX_MESSAGE_LENGTH, MAX_HISTORY_CHARS and MAX_MESSAGES.
  var MAX_CHARS = 4000;
  var MAX_HISTORY_CHARS = 12000;
  var MAX_HISTORY_MESSAGES = 20;
  var COUNT_FROM = 3000; // show the counter only near the limit
  var countEl = document.getElementById('chat-count');

  var history = [];
  // Groups this page visit's messages in the chat log.
  var conversationId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
  var busy = false;
  var hasMarkdown = typeof marked !== 'undefined' && typeof DOMPurify !== 'undefined';

  function createBubble(role) {
    var bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + role;
    messagesEl.appendChild(bubble);
    return bubble;
  }

  function scrollToBottom(force) {
    if (!force && messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight > 140) return;
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function render(bubble, text) {
    if (hasMarkdown) {
      bubble.innerHTML = DOMPurify.sanitize(marked.parse(text, { breaks: true }));
      bubble.querySelectorAll('a[href^="http"]').forEach(function (a) {
        a.target = '_blank';
        a.rel = 'noreferrer';
      });
    } else {
      bubble.style.whiteSpace = 'pre-wrap';
      bubble.textContent = text;
    }
  }

  function setBusy(next) {
    busy = next;
    inputEl.disabled = next;
    sendBtn.disabled = next;
    promptsEl.querySelectorAll('.chat-prompt').forEach(function (b) { b.disabled = next; });
  }

  function autosize() {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(inputEl.scrollHeight, 180) + 'px';
    updateCount();
  }

  // Counter near the limit; over it, Send is disabled (the box itself is not capped, so a
  // pasted job description is never cut off silently).
  function updateCount() {
    var n = inputEl.value.trim().length;
    var over = n > MAX_CHARS;
    if (countEl) {
      countEl.hidden = n < COUNT_FROM;
      countEl.textContent = over
        ? 'Too long: ' + n.toLocaleString() + ' / ' + MAX_CHARS.toLocaleString()
        : n.toLocaleString() + ' / ' + MAX_CHARS.toLocaleString();
      countEl.classList.toggle('over', over);
    }
    sendBtn.disabled = busy || over;
    inputEl.setAttribute('aria-invalid', String(over));
  }

  // The most recent turns that fit the Worker's limits, starting with a visitor message.
  function windowedHistory() {
    var out = [];
    var chars = 0;
    for (var i = history.length - 1; i >= 0 && out.length < MAX_HISTORY_MESSAGES; i--) {
      var m = history[i];
      if (m.role === 'user') {
        if (chars + m.content.length > MAX_HISTORY_CHARS) break;
        chars += m.content.length;
      }
      out.unshift(m);
    }
    while (out.length && out[0].role !== 'user') out.shift();
    return out;
  }

  async function sendMessage(text) {
    text = (typeof text === 'string' ? text : inputEl.value).trim();
    if (!text || busy || text.length > MAX_CHARS) return;

    inputEl.value = '';
    autosize();
    createBubble('user').textContent = text;
    history.push({ role: 'user', content: text });
    scrollToBottom(true);

    setBusy(true);
    var aiBubble = createBubble('ai');
    var typing = document.createElement('span');
    typing.className = 'chat-typing';
    typing.innerHTML = '<span></span><span></span><span></span>';
    aiBubble.appendChild(typing);
    scrollToBottom(true);

    var fullText = '';
    var replySig = '';
    var errorText = '';
    var frame = null;
    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        render(aiBubble, fullText);
        scrollToBottom();
      });
    }

    try {
      var response = await fetch(CHAT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: windowedHistory(), conversation: conversationId })
      });
      if (!response.ok || !response.body) {
        var err = await response.json().catch(function () { return {}; });
        errorText = err.error || '';
        throw new Error(errorText || 'Request failed');
      }
      var reader = response.body.getReader();
      var decoder = new TextDecoder();
      var buffer = '';
      var consume = function (part) {
        part.split('\n').forEach(function (line) {
          if (line.indexOf('data:') !== 0) return;
          var data = line.slice(5).trim();
          if (!data || data === '[DONE]') return;
          try {
            var json = JSON.parse(data);
            if (typeof json.sig === 'string') { replySig = json.sig; return; } // sent back so the API can trust this reply
            var delta = json.choices && json.choices[0] && json.choices[0].delta && json.choices[0].delta.content;
            if (!delta) return;
            if (typing.parentNode) typing.remove();
            fullText += delta;
            schedule();
          } catch (e) { /* ignore malformed chunk */ }
        });
      };
      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        var parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        parts.forEach(consume);
      }
      if (buffer) consume(buffer);
    } catch (e) {
      // handled below
    }

    if (frame) { cancelAnimationFrame(frame); frame = null; }
    if (typing.parentNode) typing.remove();
    setBusy(false);
    updateCount();

    if (!fullText) {
      aiBubble.classList.add('chat-error');
      aiBubble.textContent = errorText || "Sorry, I couldn't reach the assistant. Please try again, or email cybr1998@gmail.com.";
      history.pop();
    } else {
      render(aiBubble, fullText);
      history.push({ role: 'assistant', content: fullText, sig: replySig });
      scrollToBottom(true);
    }
    inputEl.focus();
  }

  var welcome = createBubble('ai');
  render(welcome, "Hi, I'm Cyber's AI assistant. I know his AI work in detail: production agents, how they're built, and the results. Pick a question below, ask your own, or paste a job description to check the fit.");

  PROMPTS.forEach(function (p) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-prompt';
    btn.textContent = p.text;
    btn.addEventListener('click', function () {
      if (p.fill) {
        inputEl.value = p.fill;
        autosize();
        inputEl.focus();
        inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
        return;
      }
      btn.remove();
      sendMessage(p.text);
    });
    promptsEl.insertBefore(btn, expandBtn);
  });

  if (expandBtn && chatSection) {
    expandBtn.addEventListener('click', function () {
      var expanded = chatSection.classList.toggle('chat-expanded');
      expandBtn.setAttribute('aria-pressed', String(expanded));
      expandBtn.setAttribute('aria-label', expanded ? 'Collapse chat' : 'Expand chat');
      expandBtn.title = expanded ? 'Collapse chat' : 'Expand chat';
      document.getElementById('chat-expand-icon-expand').hidden = expanded;
      document.getElementById('chat-expand-icon-collapse').hidden = !expanded;
      inputEl.focus();
    });
  }

  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    sendMessage();
  });
  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });
  inputEl.addEventListener('input', autosize);
})();
