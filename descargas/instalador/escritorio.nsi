; Instalador de Flashy Escritorio · Pro Video JSRHG
Unicode true
!include "MUI2.nsh"

!define NOMBRE "Flashy Escritorio"
!define VERSION "4"
!define EMPRESA "Pro Video JSRHG"
!define DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\FlashyEscritorio"
!define ICONO "..\flashy-escritorio\flashy-escritorio.ico"

Name "${NOMBRE}"
OutFile "..\FlashyEscritorio-Instalador-v${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Flashy Escritorio"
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

!define MUI_ICON "${ICONO}"
!define MUI_UNICON "${ICONO}"
!define MUI_WELCOMEPAGE_TITLE "Bienvenido a ${NOMBRE}"
!define MUI_WELCOMEPAGE_TEXT "Flashy vive en tu compu: le pedís cosas como $\"abrime Google$\" o $\"subí el volumen$\", ella las hace y te va hablando.$\r$\n$\r$\nSe instala solo para tu usuario y no necesita permisos de administrador.$\r$\n$\r$\nTocá Siguiente para continuar."
!define MUI_FINISHPAGE_TITLE "¡Listo! ${NOMBRE} quedó instalado"
!define MUI_FINISHPAGE_TEXT "Flashy aparece en un costado de la pantalla. Tocala o apretá Ctrl + Espacio para hablarle.$\r$\n$\r$\nPara cerrarla: clic derecho en su iconito, al lado del reloj."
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
!define ARGS '-NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\FlashyEscritorio.ps1"'

Function Abrir
  Exec '${PS} ${ARGS}'
FunctionEnd

Section "Instalar"
  SetOutPath "$INSTDIR"
  File "..\flashy-escritorio\FlashyEscritorio.ps1"
  File "..\flashy-escritorio\FlashyEscritorio.cs"
  File "..\flashy-escritorio\LEEME.txt"
  File "..\flashy-escritorio\flashy.png"
  File "..\flashy-escritorio\flashy-habla.png"
  File "..\flashy-escritorio\flashy-escritorio.ico"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$DESKTOP\${NOMBRE}.lnk" ${PS} '${ARGS}' "$INSTDIR\flashy-escritorio.ico" 0 SW_SHOWMINIMIZED
  CreateDirectory "$SMPROGRAMS\${NOMBRE}"
  CreateShortCut "$SMPROGRAMS\${NOMBRE}\${NOMBRE}.lnk" ${PS} '${ARGS}' "$INSTDIR\flashy-escritorio.ico" 0 SW_SHOWMINIMIZED
  CreateShortCut "$SMPROGRAMS\${NOMBRE}\Desinstalar ${NOMBRE}.lnk" "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${DESINST}" "DisplayName" "${NOMBRE}"
  WriteRegStr HKCU "${DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${DESINST}" "Publisher" "${EMPRESA}"
  WriteRegStr HKCU "${DESINST}" "DisplayIcon" "$INSTDIR\flashy-escritorio.ico"
  WriteRegStr HKCU "${DESINST}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${DESINST}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${NOMBRE}.lnk"
  RMDir /r "$SMPROGRAMS\${NOMBRE}"
  Delete "$INSTDIR\FlashyEscritorio.ps1"
  Delete "$INSTDIR\FlashyEscritorio.cs"
  Delete "$INSTDIR\flashy-habla.png"
  Delete "$INSTDIR\LEEME.txt"
  Delete "$INSTDIR\flashy.png"
  Delete "$INSTDIR\flashy-escritorio.ico"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${DESINST}"
SectionEnd
