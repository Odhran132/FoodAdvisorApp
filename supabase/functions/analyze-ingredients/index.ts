import Anthropic from 'npm:@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: { productName?: string; ingredientsText?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { productName, ingredientsText } = body;
  if (!productName || !ingredientsText) {
    return new Response(
      JSON.stringify({ error: 'productName and ingredientsText are required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-opus-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `A user is checking the ingredients of "${productName}" before buying it. Give a plain-English, non-alarmist assessment of anything notable in this ingredient list, beyond generic additive warnings. Keep it to a short paragraph.\n\nIngredients: ${ingredientsText}`,
        },
      ],
    });

    const textBlock = message.content.find((block) => block.type === 'text');
    const analysis = textBlock && textBlock.type === 'text' ? textBlock.text : '';

    return new Response(JSON.stringify({ analysis }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
