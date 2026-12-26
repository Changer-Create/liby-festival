const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('host',{
 business(data){return ipcRenderer.invoke('business',data)},
 send(data){ipcRenderer.send('stage-event',data)},
 receive(fn){ipcRenderer.on('stage-update',(_e,value)=>fn(value))}
})
