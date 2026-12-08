const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': '*',
}

export async function onRequest(context) {
  const { request, env } = context

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  let targetImageUrl = new URL(request.url).searchParams.get('url')
  if (!targetImageUrl && request.method !== 'GET' && request.method !== 'HEAD') {
    try {
      const bodyPayload = await request.json()
      targetImageUrl = bodyPayload?.url
    } catch {}
  }

  if (!targetImageUrl) {
    return new Response(
      JSON.stringify({ error: 'Falta la URL de la imagen a eliminar' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }

  const apiKey = env.VITE_X02 || env.X02_KEY || 'af5094f4148e430a96985bfe1e47090e'

  try {
    if (targetImageUrl.includes('/i/')) {
      const fileName = targetImageUrl.split('/i/')[1].split('?')[0]
      if (fileName) {
        const deleteResponse = await fetch(`https://x02.me/api/user/images/${fileName}`, {
          method: 'DELETE',
          headers: { 'x-api-key': apiKey },
        })

        if (deleteResponse.ok) {
          return new Response(
            JSON.stringify({ success: true, method: 'DELETE', fileName }),
            {
              status: 200,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            },
          )
        }

        const fallbackResponse = await fetch(`https://x02.me/api/delete/${fileName}?apiKey=${apiKey}`)
        if (fallbackResponse.ok) {
          return new Response(
            JSON.stringify({ success: true, method: 'GET', fileName }),
            {
              status: 200,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            },
          )
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Procesado' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  } catch (deleteError) {
    return new Response(
      JSON.stringify({ error: deleteError.message || 'Error al eliminar imagen' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    )
  }
}
