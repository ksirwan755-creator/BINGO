import { database, auth } from "./firebase.js";
import { ref, onValue, push, set, runTransaction, get } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

const roomsRef = ref(database, "rooms");
let stopRooms = null;
let stopGame = null;
let stopChat = null;

function randomCard() {
  const columns = Array.from({length:5}, (_,col) => {
    const start = col * 15 + 1;
    const values = Array.from({length:15}, (_,i)=>start+i);
    for(let i=values.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
    return values.slice(0,5);
  });
  const card = [];
  for(let row=0;row<5;row++) for(let col=0;col<5;col++) card.push(row===2&&col===2?"FREE":columns[col][row]);
  return card;
}
function requireUser(){const user=auth.currentUser;if(!user)throw new Error("تکایە سەرەتا بچۆ ژوورەوە.");return user;}

export function startRoomSync(onRooms){
  if(stopRooms)stopRooms();
  stopRooms=onValue(roomsRef,s=>onRooms(s.val()||{}),e=>console.error("Room sync:",e));
  return ()=>{if(stopRooms)stopRooms();stopRooms=null;};
}
export async function createOnlineRoom(data){
  const user=requireUser();
  if(!window.bingoIsAdmin)throw new Error("تەنها بەڕێوەبەر دەتوانێت ژوور دروست بکات.");
  const roomRef=push(roomsRef);
  const room={id:roomRef.key,name:data.name,type:data.type,winRule:data.winRule||"five",price:Number(data.price),capacity:Number(data.capacity),status:"waiting",createdAt:Date.now(),createdBy:user.uid,players:{},calledNumbers:[],drawPool:Array.from({length:75},(_,i)=>i+1)};
  for(let i=room.drawPool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[room.drawPool[i],room.drawPool[j]]=[room.drawPool[j],room.drawPool[i]];}
  await set(roomRef,room);
  return roomRef.key;
}
export async function joinOnlineRoom(roomId){
  const user=requireUser();
  const roomRef=ref(database,"rooms/"+roomId);
  const roomSnap=await get(roomRef);
  const room=roomSnap.val();
  if(!room)throw new Error("ئەم ژوورە نەماوە.");
  if(room.status!=="waiting")throw new Error("یارییەکە دەستی پێکردووە.");
  const playerRef=ref(database,"rooms/"+roomId+"/players/"+user.uid);
  let card=null;
  const result=await runTransaction(playerRef,current=>{
    if(current){card=current.card;return current;}
    card=randomCard();
    return {uid:user.uid,name:user.displayName||user.email||"Player",card,joinedAt:Date.now()};
  });
  if(!result.committed || !result.snapshot.exists())throw new Error("نەتوانرا بچیتە ژوورەکە.");
  const latest=await get(roomRef);
  const updated=latest.val();
  if(!updated || updated.status!=="waiting")throw new Error("ژوورەکە ئێستا داخراوە.");
  return {room:updated,card:result.snapshot.val().card};
}
function winningPattern(card,called,rule){
  const marked=card.map(n=>n==="FREE"||called.includes(Number(n)));
  const five=card.filter(n=>n!=="FREE"&&called.includes(Number(n))).length>=5;
  const rows=[];
  for(let r=0;r<5;r++)rows.push(Array.from({length:5},(_,c)=>r*5+c));
  const row=rows.some(indices=>indices.every(i=>marked[i]));
  return rule==="five"?five:rule==="row"?row:(five||row);
}
export async function callOnlineNumber(roomId){
  if(!window.bingoIsAdmin)throw new Error("تەنها بەڕێوەبەر دەتوانێت ژمارە بانگ بکات.");
  const user=requireUser();
  const roomRef=ref(database,"rooms/"+roomId);
  let picked=null;
  const result=await runTransaction(roomRef,room=>{
    if(!room || room.status==="finished" || !room.drawPool?.length)return;
    room.drawPool=room.drawPool.slice();
    room.calledNumbers=(room.calledNumbers||[]).slice();
    picked=room.drawPool.shift();
    room.calledNumbers.push(picked);
    room.lastCalled=picked;
    if(!room.winner){
      const rule=room.winRule||"five";
      const candidates=Object.values(room.players||{});
      const winner=candidates.find(p=>winningPattern(p.card||[],room.calledNumbers,rule));
      if(winner){
        room.winner={uid:winner.uid,name:winner.name||"Player",wonAt:Date.now(),rule};
        room.status="finished";
      }
    }
    room.updatedAt=Date.now();
    room.updatedBy=user.uid;
    return room;
  });
  if(!result.committed)throw new Error("هیچ ژمارەیەک نەماوە یان ژوورەکە ئامادە نییە.");
  return picked;
}
export async function sendRoomMessage(roomId,text){
  const user=requireUser();
  const message=String(text||"").trim();
  if(!message)throw new Error("نامەکە بەتاڵە.");
  if(message.length>300)throw new Error("نامەکە نابێت لە ٣٠٠ پیت زیاتر بێت.");
  const roomSnap=await get(ref(database,"rooms/"+roomId));
  const room=roomSnap.val();
  if(!room || !room.players?.[user.uid])throw new Error("تەنها یاریزانی ناو ژوور دەتوانێت نامە بنێرێت.");
  const msgRef=push(ref(database,"rooms/"+roomId+"/chat"));
  await set(msgRef,{uid:user.uid,name:user.displayName||user.email||"Player",text:message,createdAt:Date.now()});
  return msgRef.key;
}
export function watchRoomMessages(roomId,onMessages){
  if(stopChat)stopChat();
  stopChat=onValue(ref(database,"rooms/"+roomId+"/chat"),s=>onMessages(s.val()||{}),e=>console.error("Room chat:",e));
  return ()=>{if(stopChat)stopChat();stopChat=null;};
}
export function watchOnlineRoom(roomId,onRoom){
  if(stopGame)stopGame();
  stopGame=onValue(ref(database,"rooms/"+roomId),s=>onRoom(s.val()),e=>console.error("Game sync:",e));
  return ()=>{if(stopGame)stopGame();stopGame=null;};
}
window.bingoRealtime={startRoomSync,createOnlineRoom,joinOnlineRoom,callOnlineNumber,watchOnlineRoom,sendRoomMessage,watchRoomMessages};
window.dispatchEvent(new Event("bingo-realtime-ready"));
