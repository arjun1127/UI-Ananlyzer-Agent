const { parseJsonOrNull } = require('./backend/services/visionAnalyzer');

const test1 = `{
  "a": 1
}
Explanation: I saw { something }`;

const test2 = `\`\`\`json
{
  "a": 1
}
\`\`\`
Explanation: test`;

const test3 = `{
  "a": 1
}`;

console.log("Test 1:", parseJsonOrNull(test1));
console.log("Test 2:", parseJsonOrNull(test2));
console.log("Test 3:", parseJsonOrNull(test3));
