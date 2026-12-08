const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': '*',
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders })
}

export async function onRequestPost(context) {
  const { request, env } = context
  try {
    const apiKey = env.VITE_X02 || env.X02_KEY || 'af5094f4148e430a96985bfe1e47090e'
    const requestBody = await request.arrayBuffer()
    const forwardResponse = await fetch('https://x02.me/api/upload', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'content-type': request.headers.get('content-type') || 'application/octet-stream',
      },
      body: requestBody,
    })

    const responseText = await forwardResponse.text()
    let uploadedUrl = responseText.trim()
    try {
      const parsedPayload = JSON.parse(responseText)
      uploadedUrl =
        parsedPayload.url ||
        parsedPayload.link ||
        parsedPayload.direct ||
        parsedPayload.data?.url ||
        responseText.trim()
    } catch {}

    if (!forwardResponse.ok) {
      return new Response(
        JSON.stringify({ error: responseText || 'Error al subir a x02.me' }),
        {
          status: forwardResponse.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    return new Response(JSON.stringify({ url: uploadedUrl }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (uploadError) {
    return new Response(
      JSON.stringify({ error: uploadError.message || 'Error en el servidor proxy de subida' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
}
