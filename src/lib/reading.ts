/** 文ごとに表示するための分割。原文の文字・改行は保持し、括弧内では区切らない。 */
export function splitReadingLines(text: string): string[][] {
  const pairs=new Map([['「','」'],['『','』'],['（','）'],['(',')'],['【','】'],['［','］'],['〈','〉'],['《','》'],['“','”']]);
  return text.split('\n').map(line=>{
    const chars=Array.from(line), parts: string[]=[], stack: string[]=[];
    let current='';
    for(let i=0;i<chars.length;i++){
      const ch=chars[i];current+=ch;
      const closing=pairs.get(ch);
      if(closing)stack.push(closing);
      else if(stack[stack.length-1]===ch)stack.pop();
      if(stack.length===0&&'。！？!?'.includes(ch)&&i+1<chars.length&&!('。！？!?'.includes(chars[i+1]))){
        parts.push(current);current='';
      }
    }
    if(current||!parts.length)parts.push(current);
    return parts;
  });
}
