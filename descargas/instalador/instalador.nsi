; Instalador de Flashy Mouse · Pro Video JSRHG
Unicode true
!include "MUI2.nsh"

!define NOMBRE "Flashy Mouse"
!define VERSION "7"
!define EMPRESA "Pro Video JSRHG"
!define DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\FlashyMouse"

Name "${NOMBRE}"
OutFile "..\FlashyMouse-Instalador-v${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Flashy Mouse"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "${EMPRESA}"

VIProductVersion "${VERSION}.0.0.0"
VIAddVersionKey "ProductName" "${NOMBRE}"
VIAddVersionKey "CompanyName" "${EMPRESA}"
VIAddVersionKey "FileDescription" "Instalador de ${NOMBRE}"
VIAddVersionKey "FileVersion" "${VERSION}.0"
VIAddVersionKey "ProductVersion" "${VERSION}.0"
VIAddVersionKey "LegalCopyright" "${EMPRESA}"

!define MUI_ICON "flashy-mouse.ico"
!define MUI_UNICON "flashy-mouse.ico"
!define MUI_WELCOMEPAGE_TITLE "Bienvenido a ${NOMBRE}"
!define MUI_WELCOMEPAGE_TEXT "Tu celular se convierte en el mouse, el teclado y la pantalla de esta compu, por el wifi de tu casa.$\r$\n$\r$\nSe instala solo para tu usuario y no necesita permisos de administrador.$\r$\n$\r$\nTocá Siguiente para continuar."
!define MUI_FINISHPAGE_TITLE "¡Listo! ${NOMBRE} quedó instalado"
!define MUI_FINISHPAGE_TEXT "Lo vas a encontrar en el escritorio y en el menú Inicio.$\r$\n$\r$\nAl abrirlo se muestra un código QR: escanealo con el celular (en el mismo wifi). Flashy Mouse queda en el iconito de Flashy al lado del reloj. La primera vez, si Windows pregunta por el firewall, tocá Permitir."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Abrir ${NOMBRE} ahora"
!define MUI_FINISHPAGE_RUN_FUNCTION Abrir

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"

!define PS '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"'
!define ARGS '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "$INSTDIR\FlashyMouse.ps1"'

Function Abrir
  Exec '${PS} ${ARGS}'
FunctionEnd

Section "Instalar"
  SetOutPath "$INSTDIR"
  File "..\flashy-mouse\FlashyMouse.ps1"
  File "..\flashy-mouse\LEEME.txt"
  File "flashy-mouse.ico"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$DESKTOP\${NOMBRE}.lnk" ${PS} '${ARGS}' "$INSTDIR\flashy-mouse.ico" 0
  CreateDirectory "$SMPROGRAMS\${NOMBRE}"
  CreateShortCut "$SMPROGRAMS\${NOMBRE}\${NOMBRE}.lnk" ${PS} '${ARGS}' "$INSTDIR\flashy-mouse.ico" 0
  CreateShortCut "$SMPROGRAMS\${NOMBRE}\Desinstalar ${NOMBRE}.lnk" "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${DESINST}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${DESINST}" "Publisher" "${EMPRESA}"
  WriteRegStr HKCU "${DESINST}" "DisplayIcon" "$INSTDIR\flashy-mouse.ico"
  WriteRegStr HKCU "${DESINST}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${DESINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${NOMBRE}.lnk"
  RMDir /r "$SMPROGRAMS\${NOMBRE}"
  Delete "$INSTDIR\FlashyMouse.ps1"
  Delete "$INSTDIR\LEEME.txt"
  Delete "$INSTDIR\mouse.html"
  Delete "$INSTDIR\flashy-mouse.ico"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${DESINST}"
SectionEnd
