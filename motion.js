/* 出会った一冊：その日1回目だけ、判子→ジャンル→題名→作者→あらすじ の順に浮かぶ。2回目以降・「動きを減らす」設定のときは動かさない。 */
(function () {
  var KEY = 'ichigo_anim_day';
  var today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = localStorage.getItem(KEY) === today; } catch (e) {}
  if (!reduce && !seen) document.documentElement.classList.add('first');
  /* 覚えるのは、実際に作品を出したとき（work.html が Ichigo_motionSeen() を呼ぶ） */
  window.Ichigo_motionSeen = function () { try { localStorage.setItem(KEY, today); } catch (e) {} };
})();
