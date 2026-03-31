import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: Request) {
  try {
    const { topic, text, questionsCount, clientApiKey } = await req.json();

    if (!topic || (!text && topic.length < 3)) {
      return NextResponse.json({ error: 'Valid topic or text is required' }, { status: 400 });
    }

    const numQuestions = Number.isFinite(Number(questionsCount)) ? parseInt(questionsCount, 10) || 5 : 5;
    const apiKey = clientApiKey || process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. Falling back to mock quiz generation.");
      // Simulate AI processing delay
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      const questions = [];
      for (let i = 0; i < numQuestions; i++) {
        questions.push({
          id: `q_${Date.now()}_${i}`,
          questionText: `Sample Mock Question ${i + 1} about ${topic}?`,
          options: [
            `Option A for ${topic}`,
            `Option B (Correct Answer)`,
            `Option C for ${topic}`,
            `Option D for ${topic}`
          ],
          correctAnswer: 1, // index of option
          explanation: `Option B is the correct answer. Please add GEMINI_API_KEY to your .env.local to see dynamic real questions!`
        });
      }

      return NextResponse.json({
        success: true,
        quiz: {
          id: `quiz_${Date.now()}`,
          topic,
          questions,
        }
      });
    }

    try {
      console.log(`Generating ${numQuestions} questions using Gemini for topic: ${topic}`);
      const ai = new GoogleGenAI({ apiKey });
      
      const prompt = `You are an expert AI quiz maker. Create exactly ${numQuestions} multiple choice questions about "${topic}".
      
Use the following notes/context (which may contain OCR errors) to formulate the questions if relevant:
"""
${text}
"""

You MUST strictly output a valid JSON array of objects. Do not include markdown wraps like \`\`\`json. Every object must follow exactly this structure:
{
  "questionText": "The question string here",
  "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
  "correctAnswer": 0, // Integer index (0-3) of the correct option
  "explanation": "Brief explanation of why this is correct."
}
      
Return ONLY the raw JSON array.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });

      if (!response.text) {
         throw new Error("No response from AI");
      }

      // Clean up markdown code blocks if the AI stubbornly adds them
      let rawText = response.text.trim();
      
      const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        rawText = jsonMatch[1].trim();
      } else {
        const bracketMatch = rawText.match(/\[\s*\{[\s\S]*\}\s*\]/);
        if (bracketMatch) {
            rawText = bracketMatch[0];
        } else {
            rawText = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
        }
      }

      let rawQuestions;
      try {
        rawQuestions = JSON.parse(rawText);
      } catch {
        console.error("Failed to parse AI response. Raw text:", rawText);
        throw new Error("Invalid output format from AI.");
      }

      // Verify and map structure
      const questions = rawQuestions.map((q: Record<string, unknown>, i: number) => ({
        id: `q_${Date.now()}_${i}`,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation
      }));

      return NextResponse.json({
        success: true,
        quiz: {
          id: `quiz_${Date.now()}`,
          topic,
          questions,
        }
      });

    } catch (aiError: unknown) {
      let errorMessage = 'Failed to generate dynamic AI quiz.';
      const errorObj = aiError as Record<string, unknown>;
      const rawMsg = (errorObj.message as string) || '';
      
      // Determine if it's a 429 quota error to silence the massive error stack trace in the terminal
      let isQuotaError = errorObj.status === 429 || rawMsg.includes('429') || rawMsg.includes('quota') || rawMsg.includes('RESOURCE_EXHAUSTED');
      
      if (rawMsg) {
        try {
          const parsed = JSON.parse(rawMsg);
          if (parsed.error?.status === 'RESOURCE_EXHAUSTED' || parsed.error?.code === 429) {
            isQuotaError = true;
            errorMessage = 'Global API quota exhausted. Please enter your personal free Gemini API Key securely in the form below.';
          } else if (parsed.error?.message) {
            errorMessage = `Gemini AI Error: ${parsed.error.message}`;
          } else {
            errorMessage = `Gemini AI Error: ${rawMsg}`;
          }
        } catch {
          if (isQuotaError) {
            errorMessage = 'Global API quota exhausted. Please enter your personal free Gemini API Key securely in the form below.';
          } else {
            errorMessage = `Gemini AI Error: ${rawMsg}`;
          }
        }
      } else if (errorObj.status === 400 || errorObj.status === 401 || errorObj.status === 403) {
          errorMessage = 'Gemini AI Error: Invalid API key or permission denied. Check your API key below.';
      } else if (isQuotaError) {
          errorMessage = 'Global API quota exhausted. Please enter your personal free Gemini API Key securely in the form below.';
      }
      
      if (isQuotaError) {
         console.warn("[Gemini API] Global quota exhausted (429). Prompting user for personal API Key.");
      } else {
         console.error("Gemini AI integration failed:", aiError);
      }
      
      return NextResponse.json({ error: errorMessage }, { status: 500 });
    }

  } catch (error) {
    console.error('Quiz Request error:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
