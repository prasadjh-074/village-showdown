// Invitations use only build-time markup, original styles and executable code.
// Never serialize the live document, nickname, moves, or reconnect credentials.
export function assemble(template, css, js, code = '') {
  return template
    .replace('name="team-code" content=""', () => 'name="team-code" content="' + code + '"')
    .replace('<!-- STYLE -->', () => '<style id="game-style">' + css + '</style>')
    .replace(
      '<!-- SCRIPT -->',
      () => '<script id="game-script">' + js.replaceAll('</script', '<\\/script') + '</script>',
    );
}
