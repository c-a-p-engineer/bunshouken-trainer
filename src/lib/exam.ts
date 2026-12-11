/** 簡易行数。句読点の欄外処理・数字の同一マス記入は再現しない。 */
export function estimateRows(value:string):number { if(!value.trim())return 0;return value.trimEnd().replace(/\r\n?/g,'\n').split('\n').reduce((n,line)=>n+Math.max(1,Math.ceil(Array.from(line).length/22)),0) }
export function exactSelection(a:number[],b:number[]){return a.length===b.length&&new Set(a).size===a.length&&a.every(i=>b.includes(i))}

/** 形式の機械検査のみ。内容・文法・事実の正しさは判定しない。 */
export function writingChecks(value:string,min:number,max:number,essay:boolean){const rows=estimateRows(value);const paragraphs=value.trimEnd().split(/\r\n?|\n/).filter(l=>l.trim());return {rows,range:rows>=min&&rows<=max,paragraphs:paragraphs.length,structure:!essay||paragraphs.length===4,indent:!essay||paragraphs.every(l=>l.startsWith('　')),empty:!value.trim()}}
export function rubricEstimate(levels:number[],points:number):number|null{if(!levels.length||levels.some(x=>![0,1,2].includes(x)))return null;return Math.round(points*levels.reduce((a,b)=>a+b,0)/(2*levels.length))}
