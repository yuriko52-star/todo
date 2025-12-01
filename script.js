// json-server 用 Todo フル実装（GET / POST / PATCH / DELETE）
// 想定 API base:
const API_BASE = "http://localhost:5000";
const RESOURCE = "items";
document.getElementById("status").textContent = "動作テスト";
const el = {
  form: document.getElementById("add-form"),
  input: document.getElementById("todo-input"),
  list: document.getElementById("todo-list"),
  status: document.getElementById("status"),
  template: document.getElementById("item-template")
};

let items = [];

// ユーティリティ: ステータスメッセージ
function setStatus(msg, isError = false) {
  el.status.textContent = msg;
  el.status.style.color = isError ? "var(--danger)" : "var(--muted)";
  // 空メッセージ（""）のときは消すだけで OK（自動クリアなし）
  if (!msg) return;
  // メッセージがあるときだけ、2秒後に自動クリア
  
    setTimeout(() => {
      el.status.textContent = "";
      el.status.style.color = "var(--muted)";
      
    }, 2000);
  
  }


// 初期データ取得
async function fetchItems() {
  setStatus("読み込み中...");
  try {
    const res = await fetch(`${API_BASE}/${RESOURCE}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    items = await res.json();
    render(items);
    // setStatus("");
  } catch (err) {
    console.error("fetchItems:", err);
    setStatus("データの読み込みに失敗しました。json-server が動いているか確認してください。", true);
  }
}

// レンダリング
function render(list) {
  el.list.innerHTML = "";
  if (!Array.isArray(list) || list.length === 0) {
    const li = document.createElement("li");
    li.className = "todo-item";
    li.textContent = "まだアイテムがありません。追加してみましょう。";
    el.list.appendChild(li);
    return;
  }

  const tpl = el.template.content;
  list.forEach(item => {
    const node = tpl.cloneNode(true);
    const li = node.querySelector("li");
    const titleSpan = node.querySelector(".title");
    const checkbox = node.querySelector(".toggle-complete");
    const editBtn = node.querySelector(".edit-btn");
    const deleteBtn = node.querySelector(".delete-btn");

    li.dataset.id = item.id;
    titleSpan.textContent = item.title || "";
    if (item.completed) titleSpan.classList.add("completed");
    checkbox.checked = !!item.completed;

    // 完了トグル（PATCH）
    checkbox.addEventListener("change", async () => {
      const newVal = checkbox.checked;
      // optimistic UI
      titleSpan.classList.toggle("completed", newVal);
      try {
        const res = await fetch(`${API_BASE}/${RESOURCE}/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ completed: newVal })
        });
        if (!res.ok) throw new Error("更新失敗");
        const updated = await res.json();
        // 更新反映
        const idx = items.findIndex(i => i.id == item.id);
        if (idx > -1) items[idx] = updated;
      } catch (err) {
        console.error("toggle:", err);
        setStatus("完了状態の更新に失敗しました", true);
        // rollback
        checkbox.checked = !newVal;
        titleSpan.classList.toggle("completed", !newVal);
        setTimeout(()=>setStatus(""), 2000);
      }
    });

    // 編集（プロンプトで簡易実装）
    editBtn.addEventListener("click", async () => {
      const newTitle = prompt("新しいタイトルを入力してください", item.title);
      if (newTitle === null) return; // キャンセル
      const trimmed = newTitle.trim();
      if (!trimmed) { alert("空のタイトルは設定できません"); return; }
      try {
        setStatus("更新中...");
        const res = await fetch(`${API_BASE}/${RESOURCE}/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ title: trimmed })
        });
        if (!res.ok) throw new Error("更新失敗");
        const updated = await res.json();
        // items 更新 & 再描画（効率化のため最小差分で反映してもよい）
        const idx = items.findIndex(i => i.id == item.id);
        if (idx > -1) items[idx] = updated;
        render(items);
        setStatus("更新しました");
      } catch (err) {
        console.error("edit:", err);
        setStatus("編集に失敗しました", true);
        setTimeout(()=>setStatus(""), 2000);
      }
    });

    // 削除
    deleteBtn.addEventListener("click", async () => {
      if (!confirm("このアイテムを削除しますか？")) return;
      try {
        setStatus("削除中...");
        const res = await fetch(`${API_BASE}/${RESOURCE}/${encodeURIComponent(item.id)}`, {
          method: "DELETE"
        });
        if (!res.ok) throw new Error("削除失敗");
        // フロントからも削除
        items = items.filter(i => i.id != item.id);
        render(items);
        setStatus("削除しました");
      } catch (err) {
        console.error("delete:", err);
        setStatus("削除に失敗しました", true);
        setTimeout(()=>setStatus(""), 2000);
      }
    });

    el.list.appendChild(node);
  });
}

// 追加（POST）
el.form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const text = el.input.value.trim();
  if (!text) return;
  try {
    setStatus("追加中...");
    const res = await fetch(`${API_BASE}/${RESOURCE}`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ title: text, completed: false })
    });
    if (!res.ok) throw new Error("作成失敗");
    const created = await res.json();
    items.push(created);
    render(items);
    el.input.value = "";
    el.input.focus();
    setStatus("追加しました");
  } catch (err) {
    console.error("add:", err);
    setStatus("追加に失敗しました", true);
    setTimeout(()=>setStatus(""), 2000);
  }
});

// 初期化
fetchItems();
