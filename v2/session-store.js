'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
class SessionStore {
 constructor(directory){if(!directory)throw Error('Persistent directory required');this.directory=directory;this.pending=new Map();}
 file(id){if(typeof id!=='string'||!id.trim())throw Error('Customer ID required');return path.join(this.directory,crypto.createHash('sha256').update(id).digest('hex')+'.json');}
 async read(id){try{return JSON.parse(await fs.readFile(this.file(id),'utf8'));}catch(e){if(e.code==='ENOENT')return {history:[],preferences:{},product:null};throw e;}}
 async update(id,fn){const key=this.file(id);const previous=this.pending.get(key)||Promise.resolve();const task=previous.catch(()=>{}).then(async()=>{const state=await this.read(id);const next=await fn(state);if(!next||typeof next!=='object')throw Error('Invalid session');await fs.mkdir(this.directory,{recursive:true,mode:0o700});const tmp=key+'.'+crypto.randomUUID();try{await fs.writeFile(tmp,JSON.stringify(next),{mode:0o600});await fs.rename(tmp,key);}finally{await fs.rm(tmp,{force:true});}return next;});this.pending.set(key,task);try{return await task;}finally{if(this.pending.get(key)===task)this.pending.delete(key);}}
}
module.exports={SessionStore};
// Single-process deployment only; mount persistent storage outside the repository.
