import {readFileSync, writeFileSync} from "node:fs"
const read = p => readFileSync(p,"utf8").replace(/\r\n/g,"\n")
const logic = read("check.mjs").split("// End of shared calculator")[0].split("\n").slice(1).join("\n")
const app = read("src/sheet.html")
  .replace("<!--LOGO-->",()=>read("docs/logo.svg").replace("<svg ", '<svg role="img" aria-label="Tokenta" '))
  .replace("// LOGIC",()=>logic)
writeFileSync("Tokenta-Check.html",app)
writeFileSync("docs/Tokenta-Check.html",app)
