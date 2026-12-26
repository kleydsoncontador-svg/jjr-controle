' Inicia a ponte da rede escondida (sem janela) — usado na inicialização do Windows.
Set sh = CreateObject("WScript.Shell")
sh.Run """C:\Program Files\nodejs\node.exe"" ""C:\jjr-controle\ponte-rede.js""", 0, False
