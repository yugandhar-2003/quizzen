import { GoogleGenAI } from '@google/genai';
async function test() {
  const ai = new GoogleGenAI({ apiKey: 'key' });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: 'hello'
  });
  console.log(response);
}
test().catch(console.error);
