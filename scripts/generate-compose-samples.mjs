import { registerHooks } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { variants } from "../lib/compose/options.ts";

const hook = registerHooks({ resolve(s,c,next) {
  return next(s === "./options" ? "./options.ts" : s,c);
}});
const { generateButtonCode } = await import("../lib/compose/generate-button-code.ts");
hook.deregister();
const root = join(tmpdir(),"ilsengga-android-verification","src/main/kotlin/mvp");
await mkdir(root, {recursive:true});
let i = 0;
for (const variant of variants) {
  for (const patch of [
    {}, {text:"",flat:true,border:"none",vertical:0},
    {text:'한日👋 "\\$name\n',enabled:false,containerColor:"#ff123456",contentColor:"#FFFFFFFF",
      disabledContainerColor:"#88444444",disabledContentColor:"#FF998877",fontSize:20,weight:700,
      width:220,height:60,radius:8,horizontal:20,border:"custom",borderWidth:2,borderColor:"#FF112233",
      elevation:3,leading:"Check",trailing:"Close",iconSize:18,spacing:0,iconColor:"#FF123456"},
    {leading:"Add",spacing:12,weight:400,radius:0,elevation:0}
  ]) {
    const code = generateButtonCode({text:"Button",theme:"light",enabled:true,variant,...patch});
    await writeFile(join(root, "Example" + i + ".kt"), "package verification.example" + i + "\n\n" + code);
    i++;
  }
}
console.log(i + " generated samples in " + root);
