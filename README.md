# BadShell

A Windows terminal emulator built with Tauri (Rust + React). ConPTY backend, xterm.js frontend. Windows only.

Only basic functionality is implemented. Likely only useful as a reference or template, not for daily use.

## Building

Requires [Rust](https://rustup.rs), [Node.js](https://nodejs.org), and [Tauri CLI prerequisites](https://tauri.app/start/prerequisites/).

```
npm install
npx tauri build
```

The executable will be at `src-tauri/target/release/badshell.exe`.
