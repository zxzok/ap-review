/* ============================================================
   题目详解渲染（中英双语 + 分步播放）
   数据：item.detail = {
     tests:{en,zh}, idea:{en,zh},
     steps:[{en,zh,m?}],            m = 独立公式的 TeX（不带定界符）
     answer:{en,zh}, why:[{k,en,zh}], trap:{en,zh}, check:{en,zh},
     keyIssue?:{en,zh}              老师原卷答案存疑时的说明
   }
   Detail.html(item) 返回 HTML；Detail.mount(root) 在插入页面后调用，绑定分步播放。
   格式和写法见 content/DETAIL.md。本系统没有动画，anim 字段固定为 null，这里不处理。
   ============================================================ */
(function (G) {
  'use strict';
  const L = (o) => (o ? `<span class="zh">${o.zh || o.en || ''}</span><span class="en">${o.en || o.zh || ''}</span>` : '');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function html(it) {
    const d = it && it.detail;
    if (!d) return '';
    const steps = (d.steps || []).map((s, i) => `<li data-i="${i}">${L(s)}${s.m ? `<div class="m">\\[${s.m}\\]</div>` : ''}</li>`).join('');
    const multi = (it.ans || '').length > 1 || (it.flags || []).includes('multi');
    const why = (d.why || []).map((w) => `<li><b>(${esc(w.k)})</b> ${L(w)}</li>`).join('');
    return `<div class="detail">
      ${d.tests ? `<p class="dt-tests"><span class="dt-tag"><span class="zh">考点</span><span class="en">Tests</span></span> ${L(d.tests)}</p>` : ''}
      ${d.idea ? `<div class="key dt-idea"><span class="lab"><span class="zh">思路</span><span class="en">Approach</span></span>${L(d.idea)}</div>` : ''}
      ${steps ? `<div class="dt-steps"><div class="dt-bar"><b><span class="zh">分步讲解</span><span class="en">Step by step</span></b>
          <span class="sp"></span><button type="button" class="btn-sec small" data-dt-play>▶ <span class="zh">逐步播放</span><span class="en">Play steps</span></button>
          <button type="button" class="btn-sec small" data-dt-next hidden><span class="zh">下一步</span><span class="en">Next step</span></button>
          <button type="button" class="btn-sec small" data-dt-all hidden><span class="zh">全部显示</span><span class="en">Show all</span></button></div>
        <ol class="dt-ol">${steps}</ol></div>` : ''}
      ${d.keyIssue ? `<div class="trap dt-key"><span class="lab"><span class="zh">答案存疑</span><span class="en">Answer key note</span></span>${L(d.keyIssue)}</div>` : ''}
      ${d.answer ? `<p class="dt-answer"><span class="dt-tag ok"><span class="zh">答案</span><span class="en">Answer</span></span> ${L(d.answer)}</p>` : ''}
      ${why ? `<div class="dt-why"><p class="dt-h">${multi ? '<span class="zh">逐个选项判断</span><span class="en">Option by option</span>' : '<span class="zh">其他选项错在哪</span><span class="en">Why the other choices are wrong</span>'}</p><ul>${why}</ul></div>` : ''}
      ${d.trap ? `<div class="trap"><span class="lab"><span class="zh">易错</span><span class="en">Trap</span></span>${L(d.trap)}</div>` : ''}
      ${d.check ? `<div class="why dt-check"><span class="lab"><span class="zh">10 秒检查</span><span class="en">10-second check</span></span>${L(d.check)}</div>` : ''}
    </div>`;
  }

  function mount(root) {
    root.querySelectorAll('.dt-steps').forEach((st) => {
      const lis = [...st.querySelectorAll('.dt-ol > li')];
      const play = st.querySelector('[data-dt-play]'), next = st.querySelector('[data-dt-next]'), all = st.querySelector('[data-dt-all]');
      if (!play || !lis.length || st.dataset.bound) return;
      st.dataset.bound = '1';
      let i = 0, timer = 0;
      const show = (n) => { lis.forEach((li, k) => { li.classList.toggle('hid', k > n); li.classList.toggle('cur', k === n); }); };
      const stop = () => { clearInterval(timer); timer = 0; };
      const step = () => { i++; if (i >= lis.length) { stop(); finish(); return; } show(i); lis[i].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
      const finish = () => { lis.forEach((li) => li.classList.remove('hid', 'cur')); next.hidden = true; all.hidden = true; play.hidden = false; };
      play.addEventListener('click', () => {
        i = 0; show(0); play.hidden = true; next.hidden = false; all.hidden = false;
        stop(); timer = setInterval(() => { if (!st.isConnected) return stop(); step(); }, 3200);
      });
      next.addEventListener('click', () => { stop(); step(); });
      all.addEventListener('click', () => { stop(); finish(); });
    });
  }

  G.Detail = { html, mount };
})(typeof window !== 'undefined' ? window : globalThis);
