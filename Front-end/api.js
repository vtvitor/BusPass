const API = (() => {
  const BASE = window.BUSPASS_API_URL || "https://backend-projeto-tkvz.onrender.com/api";
  async function call(path, options = {}) {
    const session = (() => {
      try { return JSON.parse(sessionStorage.getItem("buspass.session.v1") || "null"); }
      catch { return null; }
    })();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), path.startsWith("/auth/") ? 60000 : 30000);
    let response;
    let text;
    try {
      response = await fetch(BASE + path, {
        ...options, signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(session?.token ? { Authorization: "Bearer " + session.token } : {}),
          ...(options.headers || {})
        }
      });
      text = await response.text();
    } catch (error) {
      throw new Error(error.name === "AbortError" ? "O servidor demorou a responder. Confira se a operação foi concluída antes de tentar novamente." : "Sem conexão com a API. Confira sua internet e tente novamente.");
    } finally { clearTimeout(timeout); }
    let body;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    if (!response.ok) {
      if (response.status === 401 && !path.startsWith("/auth/")) {
        sessionStorage.removeItem("buspass.session.v1");
      }
      const error = new Error(body?.message || body?.detail || "Erro " + response.status);
      error.status = response.status;
      throw error;
    }
    return body;
  }
  return {
    register: data => call("/auth/register", {method:"POST",body:JSON.stringify(data)}),
    login: data => call("/auth/login", {method:"POST",body:JSON.stringify(data)}),
    listarCartoes: id => call("/cartoes?usuarioId=" + encodeURIComponent(id)),
    criarCartao: data => call("/cartoes", {method:"POST",body:JSON.stringify(data)}),
    recarregarCartao: (id,valorCentavos) => call("/cartoes/"+encodeURIComponent(id)+"/recarga",{
      method:"POST",body:JSON.stringify({valorCentavos})
    }),
    bloquearCartao: (id,senha) => call("/cartoes/"+encodeURIComponent(id)+"/bloquear",{
      method:"PATCH",body:JSON.stringify({senha})
    }),
    historicoCartao: id => call("/cartoes/"+encodeURIComponent(id)+"/historico"),
    deletarCartao: id => call("/cartoes/"+encodeURIComponent(id),{method:"DELETE"}),
    listarLinhas: () => call("/linhas"),
    listarPontos: () => call("/pontos")
  };
})();
