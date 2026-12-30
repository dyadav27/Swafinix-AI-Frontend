import type { ChatSession } from "../pages/ChatPage";

export function signOut(storage: Storage) {
  storage.removeItem("token");
  storage.removeItem("user");
}

export function chatHistory(storage: Storage, account: string) {
  if (!account) throw new Error("Missing account");
  const prefix = "swafinix:chats:v1:" + account + ":";
  const selected = prefix + "selected";
  const key = (id:string) => prefix + "chat:" + id;
  let previous = new Map<string,ChatSession>();

  function read() {
    const sessions: ChatSession[] = [];
    for (let i=0; i<storage.length; i++) {
      const name = storage.key(i);
      if (!name?.startsWith(key(""))) continue;
      try {
        const chat:ChatSession = JSON.parse(storage.getItem(name) || "null");
        if (!chat?.id || key(chat.id)!==name || typeof chat.title!=="string" ||
            !Array.isArray(chat.messages) || !chat.messages.every(m=>typeof m?.content==="string")) continue;
        chat.lastUpdated = new Date(chat.lastUpdated);
        if (!Number.isFinite(chat.lastUpdated.getTime())) continue;
        chat.messages.forEach(m=>{m.timestamp = new Date(m.timestamp);});
        sessions.push(chat);
      } catch { /* One unreadable record should not hide the other chats. */ }
    }
    sessions.sort((a,b)=>b.lastUpdated.getTime()-a.lastUpdated.getTime());
    previous = new Map(sessions.map(chat=>[chat.id,chat]));
    const id = storage.getItem(selected);
    const active = sessions.find(c=>c.id===id && !c.archived) || sessions.find(c=>!c.archived);
    return {sessions,current:active?.id ?? null};
  }

  function write(sessions:ChatSession[],current:string|null) {
    // Only update changed conversations. Another tab may have added others.
    const next = new Map(sessions.map(chat=>[chat.id,chat]));
    for (const id of previous.keys()) if (!next.has(id)) storage.removeItem(key(id));
    for (const chat of sessions) {
      if (previous.get(chat.id)!==chat) storage.setItem(key(chat.id),JSON.stringify(chat));
    }
    if (current) storage.setItem(selected,current);
    else storage.removeItem(selected);
    previous = next;
  }
  return {read,write};
}
