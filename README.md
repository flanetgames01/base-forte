# NetGames Pro Fit

Projeto web independente para calistenia e treino de força, com layout responsivo e instalação como PWA no Android. Não requer servidor de aplicação, login ou biblioteca de terceiros.

## Rodar localmente

Na pasta do projeto, execute `python -m http.server 8000` e abra `http://localhost:8000`. Para executar os testes de lógica, use `npm test` com Node.js instalado.

## Hospedar no GitHub Pages

1. Envie o **conteúdo** desta pasta para a raiz de um repositório GitHub.
2. No repositório, em **Settings → Pages**, escolha **Deploy from a branch**, o branch principal e **/ (root)**.
3. Abra a URL HTTPS indicada pelo Pages. No Android, use a opção de instalar o app ou adicionar à tela inicial.

Os caminhos são relativos à pasta publicada. O ZIP contém o projeto completo e os vídeos. No primeiro acesso, aguarde o navegador armazenar os arquivos para que a biblioteca funcione offline. As rotinas, sessões em andamento e o histórico ficam no navegador desse dispositivo e origem. Limpar os dados do site também limpa os treinos.

## Recursos

- Rotinas por dia da semana e quatro planos iniciais. Cada série pode usar repetições ou tempo, com descanso ajustável.
- Biblioteca filtrável por nome, modalidade, equipamento e músculos trabalhados.
- Clipes MP4 produzidos a partir de sequências de poses fotorealistas, com modelos feminino e masculino. Cada clipe demonstra um ciclo. O player permite pausar, arrastar e repetir. As duas opções são modelos da demonstração.
- Treino guiado com cronômetros, registro de carga por halter e histórico de séries confirmadas.
- O guia referencia as recomendações da OMS e apresenta um exemplo de intervalo com trenó ajustável.

As poses fotográficas da biblioteca reutilizam recursos originais do projeto NetGames Fit do mesmo autor, além de demonstrações criadas para o Base Forte. A interface, a estrutura de dados e o projeto de hospedagem são próprios do Base Forte.

## Versão 2.0

- **Treino** com início compacto e atalhos para rotina e modo teste.
- Marcação e desfazer série, descanso ajustável e revisão antes de salvar.
- **Evolução** com correção de séries, exclusão reversível e filtros por período.
- **Ajustes** com padrão de descanso, som, reprodução, modelo e backup.
- 24 exercícios com 48 demonstrações em MP4. Seis movimentos e quatro rotinas foram adicionados.
- A atualização usa a mesma chave de dados da versão 1.0. Publique na mesma URL para manter acesso aos dados locais já existentes.

## Versão 2.1

NetGames Pro Fit é a nova identidade do Base Forte. Para atualizar a instalação existente, envie os arquivos à mesma pasta do GitHub Pages. Os dados locais, a chave de armazenamento, o escopo e o identificador da PWA continuam compatíveis com a versão anterior. Quando a versão antiga estiver em uso, feche e reabra o app para o navegador ativar o novo cache.

As abas são Hoje, Treinos, Evolução e Ajustes. Treinos contém o plano e a biblioteca. O gráfico de Evolução mostra o maior valor registrado no dia para cada métrica e exercício. A referência Última vez mostra a última série do movimento e do tipo de meta correspondente no treino salvo mais recente.
