import { createServer } from 'node:http';
import { Server } from 'socket.io';

const httpServer=createServer((req,res)=>{
  res.writeHead(200,{'content-type':'text/plain; charset=utf-8'});
  res.end('AS YOU WISH multiplayer server is running.');
});
const io=new Server(httpServer,{cors:{origin:'*',methods:['GET','POST']},maxHttpBufferSize:1e5});
const rooms=new Map();

io.on('connection',socket=>{
  let roomName=null;
  socket.on('join-room',payload=>{
    const room=String(payload?.room||'city-square').slice(0,40);
    roomName=room;
    if(!rooms.has(room))rooms.set(room,new Map());
    const members=rooms.get(room);
    const snapshot=[...members.entries()].map(([id,p])=>({id,...p}));
    socket.join(room);
    socket.emit('room-state',snapshot);
    members.set(socket.id,{x:Number(payload?.position?.x)||0,z:Number(payload?.position?.z)||0,rotation:0});
    socket.to(room).emit('player-joined',{id:socket.id});
  });
  socket.on('move',payload=>{
    if(!roomName||!rooms.has(roomName))return;
    const x=Number(payload?.x),z=Number(payload?.z),rotation=Number(payload?.rotation);
    if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(rotation))return;
    const p={x:Math.max(-190,Math.min(190,x)),z:Math.max(-190,Math.min(190,z)),rotation};
    rooms.get(roomName).set(socket.id,p);
    socket.to(roomName).volatile.emit('player-moved',{id:socket.id,...p});
  });
  socket.on('disconnect',()=>{
    if(!roomName)return;
    const members=rooms.get(roomName);
    members?.delete(socket.id);
    socket.to(roomName).emit('player-left',socket.id);
    if(members?.size===0)rooms.delete(roomName);
  });
});
const port=process.env.PORT||3001;
httpServer.listen(port,'0.0.0.0',()=>console.log(`AS YOU WISH server listening on ${port}`));
