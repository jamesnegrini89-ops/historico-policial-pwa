# Histórico Policial Offline — PWA v1.2

Primeira versão demonstrativa de um aplicativo PWA que funciona offline e auxilia na redação de históricos policiais.

## O que já funciona

- Instalação como aplicativo no Android ou computador.
- Funcionamento offline após a primeira abertura pelo GitHub Pages.
- Geração de histórico por regras locais.
- Limite opcional de 500 caracteres.
- Perguntas de conferência, procedimentos e alertas.
- Salvamento de históricos no próprio aparelho por IndexedDB.
- Importação e exportação de uma base de procedimentos em JSON.
- Cópia e exportação do histórico em TXT.

## Importante

A base incluída é apenas demonstrativa. Ela não é POP oficial, parecer jurídico ou orientação institucional.

Para utilizar o POP real:

1. Envie o PDF, DOCX ou texto autorizado.
2. O conteúdo deve ser revisado e transformado em `data/base-procedimentos.json`.
3. Documentos internos ou restritos não devem ser publicados em repositório público.
4. Uma alternativa segura é manter a base fora do GitHub e importá-la localmente no aparelho.

## Publicação no GitHub Pages

1. Crie um repositório público no GitHub.
2. Envie todos os arquivos e pastas deste projeto, mantendo a estrutura.
3. Abra `Settings`.
4. Entre em `Pages`.
5. Em `Build and deployment`, escolha `Deploy from a branch`.
6. Selecione a branch `main` e a pasta `/root`.
7. Salve e aguarde o endereço do site.
8. Abra o endereço no Chrome do celular e use `Adicionar à tela inicial` ou o botão `Instalar aplicativo`.

## Teste local

Service workers não funcionam corretamente ao abrir `index.html` diretamente como arquivo.

Use um servidor local, por exemplo:

```bash
python -m http.server 8000
```

Depois abra:

```text
http://localhost:8000
```

## Atualização do cache

Ao alterar arquivos, mude o valor de `CACHE_NAME` em `service-worker.js`, por exemplo:

```js
const CACHE_NAME = "historico-policial-v1.0.1";
```

## Segurança

- Não armazene dados sensíveis no GitHub.
- Não envie POP restrito para repositório público.
- Os históricos salvos ficam no navegador e podem ser apagados ao limpar os dados do site.
- Revise toda sugestão antes de qualquer uso oficial.


## Base jurídica federal v1.1

A pasta `data` agora contém `base-juridica.json`, com:

- Constituição Federal;
- Código Penal e Código de Processo Penal;
- Lei das Contravenções Penais;
- Lei dos Juizados Especiais;
- Lei de Drogas;
- Lei Maria da Penha;
- Estatuto do Desarmamento;
- Lei de Abuso de Autoridade;
- Lei e decreto federais sobre uso da força;
- Código de Trânsito Brasileiro;
- ECA, Lei nº 13.431/2017 e Lei Henry Borel;
- Estatuto da Pessoa Idosa;
- leis de crimes raciais, tortura e crimes hediondos;
- identificação criminal, SUSP e Lei Orgânica Nacional das PMs;
- Tema 280, Tema 506, Súmula Vinculante 11 e jurisprudência do STJ sobre busca pessoal.

A revisão informada é de 01/07/2026. Os conteúdos offline são resumos de apoio e referências.
O texto consolidado oficial deve ser consultado pelos links quando houver internet.

## Limite da base

Não existe uma lista fechada de “todas as leis necessárias” para qualquer ocorrência.
Também podem ser necessárias normas estaduais do Rio Grande do Sul, resoluções, portarias,
jurisprudência posterior, POPs e ordens de serviço. Essas fontes devem ser adicionadas com controle de versão.


## Integração do POP BM 2026

O aplicativo aceita o arquivo `base-pop-bm-2026-importacao-local.json`, extraído e estruturado a partir da coletânea de abril de 2026.
A base contém 86 POPs, do 1.1 ao 6.52, com páginas, atualização informada, providências, observações e práticas a evitar.

### Publicação segura no GitHub

1. Publique somente a pasta do aplicativo público.
2. Não envie `base-pop-bm-2026-importacao-local.json` ao repositório público.
3. Abra o aplicativo no aparelho.
4. Entre em `Base de procedimentos`.
5. Selecione o JSON do POP e toque em `Importar e ativar base`.
6. A base será salva no IndexedDB e continuará funcionando offline.

O pacote privado contém a base em `data/base-pop-bm-2026.json` e serve apenas para uso local/controlado. Não o publique em GitHub Pages público.
