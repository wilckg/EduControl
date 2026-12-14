/* Checagem leve de sintaxe TS/TSX e imports relativos; não substitui npm run build. */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const base = path.resolve(__dirname, '..', 'frontend', 'src');
const problems = [];
let total = 0;
function scan(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { scan(file); continue; }
    if (!/\.tsx?$/.test(file)) continue;
    total += 1;
    const content = fs.readFileSync(file, 'utf8');
    const source = ts.createSourceFile(file, content, ts.ScriptTarget.ES2022, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    for (const diag of source.parseDiagnostics) problems.push(`${file}: ${ts.flattenDiagnosticMessageText(diag.messageText, ' ')}`);
    const imports = /from\s*['"](\.{1,2}\/[^'"]+)['"]/g;
    let match;
    while ((match = imports.exec(content))) {
      const target = path.resolve(path.dirname(file), match[1]);
      if (!['','.tsx','.ts','.jsx','.js','/index.tsx','/index.ts'].some(suffix => fs.existsSync(target + suffix))) problems.push(`${file}: import não localizado: ${match[1]}`);
    }
  }
}
scan(base);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`OK: ${total} arquivos TS/TSX analisados e imports relativos localizados.`);
