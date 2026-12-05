// LIDEL MED — catálogo com busca, filtro, ordenação e janela de detalhes.
// Os produtos continuam vindo de produtos.json, como antes.
// Nenhum nome, preço, imagem ou descrição foi alterado aqui.

var WHATS_NUMERO = '557398144898';

var todosProdutos = [];
var buscaAtual = '';
var categoriaAtual = 'Todos';
var ordemAtual = 'destaques';

function escaparHtml(texto) {
  return String(texto == null ? '' : texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatarBRL(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function normalizarCategoria(produto) {
  var categoria = (produto.categoria || '').trim();
  if (!categoria) return 'Diversos';
  if (categoria.toLowerCase() === 'curativo') return 'Curativos';
  return categoria;
}

function semPreco(produto) {
  return Number(produto.preco_avista || 0) === 0 &&
    Number(produto.preco_cartao || 0) === 0;
}

function textoPreco(produto) {
  if (semPreco(produto)) {
    return 'Preço sob consulta';
  }
  return 'À vista: ' + formatarBRL(produto.preco_avista) +
    ' • Cartão: ' + formatarBRL(produto.preco_cartao);
}

function textoEstoque(produto) {
  return Number(produto.estoque || 0) > 0 ? 'Em estoque' : 'Consultar disponibilidade';
}

function classeEstoque(produto) {
  return Number(produto.estoque || 0) > 0 ? 'estoque-em' : 'estoque-consultar';
}

function linkWhats(produto) {
  var mensagem;
  if (semPreco(produto)) {
    mensagem = 'Olá! Quero saber o preço do ' + produto.nome;
  } else {
    mensagem = 'Olá! Quero o ' + produto.nome +
      ' — À vista: ' + formatarBRL(produto.preco_avista) +
      ' / Cartão: ' + formatarBRL(produto.preco_cartao);
  }
  return 'https://wa.me/' + WHATS_NUMERO + '?text=' + encodeURIComponent(mensagem);
}

function produtosFiltrados() {
  var termo = buscaAtual.trim().toLowerCase();
  var lista = todosProdutos.filter(function (p) {
    var naCategoria = categoriaAtual === 'Todos' ||
      normalizarCategoria(p) === categoriaAtual;
    if (!naCategoria) return false;
    if (!termo) return true;
    var texto = (p.nome + ' ' + (p.descricao || '') + ' ' + normalizarCategoria(p)).toLowerCase();
    return texto.indexOf(termo) !== -1;
  });

  if (ordemAtual === 'menor-preco') {
    lista.sort(function (a, b) {
      var pa = semPreco(a) ? Infinity : Number(a.preco_avista);
      var pb = semPreco(b) ? Infinity : Number(b.preco_avista);
      return pa - pb;
    });
  } else if (ordemAtual === 'maior-preco') {
    lista.sort(function (a, b) {
      var pa = semPreco(a) ? -1 : Number(a.preco_avista);
      var pb = semPreco(b) ? -1 : Number(b.preco_avista);
      return pb - pa;
    });
  } else if (ordemAtual === 'nome') {
    lista.sort(function (a, b) {
      return String(a.nome).localeCompare(String(b.nome), 'pt-BR');
    });
  }
  // "destaques": mantém a ordem original do produtos.json.
  return lista;
}

function renderizarCategorias() {
  var div = document.getElementById('categorias');
  var contagem = {};
  todosProdutos.forEach(function (p) {
    var categoria = normalizarCategoria(p);
    contagem[categoria] = (contagem[categoria] || 0) + 1;
  });
  var categorias = Object.keys(contagem).sort(function (a, b) {
    return a.localeCompare(b, 'pt-BR');
  });

  var html = '<button type="button" class="chip' +
    (categoriaAtual === 'Todos' ? ' ativo' : '') +
    '" data-categoria="Todos">Todos ' + todosProdutos.length + '</button>';
  categorias.forEach(function (categoria) {
    html += '<button type="button" class="chip' +
      (categoriaAtual === categoria ? ' ativo' : '') +
      '" data-categoria="' + escaparHtml(categoria) + '">' +
      escaparHtml(categoria) + ' ' + contagem[categoria] + '</button>';
  });
  div.innerHTML = html;
}

function renderizarProdutos() {
  var div = document.getElementById('produtos');
  var lista = produtosFiltrados();

  document.getElementById('contador').textContent =
    'Mostrando ' + lista.length + ' de ' + todosProdutos.length + ' produtos';

  if (!lista.length) {
    div.innerHTML = '<p>Nenhum produto encontrado. Tente outra busca ou categoria.</p>';
    return;
  }

  div.innerHTML = lista.map(function (p) {
    var precoHtml;
    if (semPreco(p)) {
      precoHtml = '<p class="preco-consulta">Preço sob consulta</p>';
    } else {
      precoHtml = '<p class="preco-avista"><b>À vista: ' + formatarBRL(p.preco_avista) + '</b></p>' +
        '<p class="preco-parcelado">Cartão: ' + formatarBRL(p.preco_cartao) + '</p>';
    }
    return '<article class="card-produto" data-id="' + p.id + '" tabindex="0" role="button" aria-label="Ver detalhes de ' + escaparHtml(p.nome) + '">' +
      '<img src="imagens/' + escaparHtml(p.imagem) + '" alt="' + escaparHtml(p.nome) + '" loading="lazy">' +
      '<h3>' + escaparHtml(p.nome) + '</h3>' +
      '<p>' + escaparHtml(p.descricao || '') + '</p>' +
      precoHtml +
      '<p class="estoque ' + classeEstoque(p) + '">' + textoEstoque(p) + '</p>' +
      '<a href="' + linkWhats(p) + '" target="_blank" class="btn-whats">Comprar no Whats</a>' +
      '</article>';
  }).join('');
}

// ---- Janela de detalhes do produto ----

function abrirModal(id) {
  var produto = null;
  todosProdutos.forEach(function (p) {
    if (Number(p.id) === Number(id)) produto = p;
  });
  if (!produto) return;

  var modal = document.getElementById('modal-produto');
  document.getElementById('modal-imagem').src = 'imagens/' + produto.imagem;
  document.getElementById('modal-imagem').alt = produto.nome;
  document.getElementById('modal-categoria').textContent = normalizarCategoria(produto);
  document.getElementById('modal-nome').textContent = produto.nome;
  document.getElementById('modal-descricao').textContent = produto.descricao || '';
  document.getElementById('modal-estoque').textContent = textoEstoque(produto);
  document.getElementById('modal-estoque').className = 'modal-estoque ' + classeEstoque(produto);
  document.getElementById('modal-whats').href = linkWhats(produto);

  var precoAvista = document.getElementById('modal-preco-avista');
  var precoCartao = document.getElementById('modal-preco-cartao');
  if (semPreco(produto)) {
    precoAvista.textContent = 'Preço sob consulta';
    precoAvista.className = 'preco-consulta';
    precoCartao.textContent = 'Consulte o valor pelo WhatsApp.';
    precoCartao.className = 'preco-parcelado';
  } else {
    precoAvista.textContent = 'À vista: ' + formatarBRL(produto.preco_avista);
    precoAvista.className = 'preco-avista';
    precoCartao.textContent = 'Cartão: ' + formatarBRL(produto.preco_cartao);
    precoCartao.className = 'preco-parcelado';
  }

  modal.classList.add('aberto');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.getElementById('modal-fechar').focus();
}

function fecharModal() {
  var modal = document.getElementById('modal-produto');
  modal.classList.remove('aberto');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

async function carregarProdutos() {
  try {
    var resposta = await fetch('produtos.json');
    if (!resposta.ok) throw new Error('Arquivo produtos.json não encontrado');

    todosProdutos = await resposta.json();
    renderizarCategorias();
    renderizarProdutos();
  } catch (erro) {
    document.getElementById('produtos').innerHTML = 'Erro: ' + erro.message;
  }
}

document.getElementById('busca').addEventListener('input', function (evento) {
  buscaAtual = evento.target.value;
  renderizarProdutos();
});

document.getElementById('ordenar').addEventListener('change', function (evento) {
  ordemAtual = evento.target.value;
  renderizarProdutos();
});

document.getElementById('categorias').addEventListener('click', function (evento) {
  var botao = evento.target.closest('.chip');
  if (!botao) return;
  categoriaAtual = botao.getAttribute('data-categoria');
  renderizarCategorias();
  renderizarProdutos();
});

// Clicar em um produto abre a janela de detalhes.
// O clique no botão "Comprar no Whats" continua indo para o WhatsApp.
document.getElementById('produtos').addEventListener('click', function (evento) {
  if (evento.target.closest('a')) return;
  var card = evento.target.closest('.card-produto');
  if (card) abrirModal(card.getAttribute('data-id'));
});

document.getElementById('produtos').addEventListener('keydown', function (evento) {
  if (evento.key !== 'Enter' && evento.key !== ' ') return;
  var card = evento.target.closest('.card-produto');
  if (card) {
    evento.preventDefault();
    abrirModal(card.getAttribute('data-id'));
  }
});

document.getElementById('modal-fechar').addEventListener('click', fecharModal);

document.getElementById('modal-produto').addEventListener('click', function (evento) {
  if (evento.target === this) fecharModal();
});

document.addEventListener('keydown', function (evento) {
  if (evento.key === 'Escape') fecharModal();
});

// ---- Botão "Baixar o App" (instalar na tela inicial) ----
// O site já é um PWA (manifest.json + sw.js no repositório).
// No Android/Chrome o navegador oferece a instalação; no iPhone
// não há instalação automática, então mostramos o passo a passo.
var promptInstalar = null;
var btnInstalar = document.getElementById('btn-instalar');
var ajudaInstalar = document.getElementById('instalar-ajuda');

function ehIPhone() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function appJaInstalado() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}

window.addEventListener('beforeinstallprompt', function (evento) {
  evento.preventDefault();
  promptInstalar = evento;
});

window.addEventListener('appinstalled', function () {
  if (btnInstalar) btnInstalar.textContent = '✓ App instalado';
});

if (btnInstalar) {
  if (appJaInstalado()) {
    btnInstalar.textContent = '✓ App instalado';
  }
  btnInstalar.addEventListener('click', async function () {
    if (appJaInstalado()) {
      ajudaInstalar.textContent = 'O app LIDEL MED já está instalado neste celular.';
      ajudaInstalar.hidden = false;
      return;
    }
    if (promptInstalar) {
      promptInstalar.prompt();
      var escolha = await promptInstalar.userChoice;
      promptInstalar = null;
      if (escolha && escolha.outcome === 'accepted') {
        btnInstalar.textContent = '✓ App instalado';
        ajudaInstalar.hidden = true;
      }
      return;
    }
    // Sem prompt do navegador: mostra o passo a passo manual.
    if (ehIPhone()) {
      ajudaInstalar.textContent = 'No iPhone: abra a loja no Safari, toque em Compartilhar (o quadrado com a seta para cima) e em “Adicionar à Tela de Início”.';
    } else {
      ajudaInstalar.textContent = 'No Android: toque nos três pontinhos do Chrome e em “Instalar app” ou “Adicionar à tela inicial”.';
    }
    ajudaInstalar.hidden = false;
  });
}

carregarProdutos();
