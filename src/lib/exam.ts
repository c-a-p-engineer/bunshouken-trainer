/** 簡易行数。句読点の欄外処理・数字の同一マス記入は再現しない。 */
export function estimateRows(value:string):number { if(!value.trim())return 0;return value.trimEnd().replace(/\r\n?/g,'\n').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(Array.from(line).length/22)),0) }
export function exactSelection(a:number[],b:number[]){return a.length===b.length&&new Set(a).size===a.length&&a.every(i=>b.includes(i))}
