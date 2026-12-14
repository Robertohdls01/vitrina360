# Flashy Escritorio · Pro Video JSRHG
# Abre a Flashy en la compu. Se cierra desde el iconito de Flashy al lado del reloj.
$carpeta = Split-Path -Parent $MyInvocation.MyCommand.Path
try {
    Add-Type -Path (Join-Path $carpeta 'FlashyEscritorio.cs') -ReferencedAssemblies System.Windows.Forms, System.Drawing, System.Web.Extensions
    [FlashyEscritorio]::Run($carpeta)
} catch {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show("Flashy Escritorio no pudo abrir.`n`n" + $_.Exception.Message, 'Flashy Escritorio') | Out-Null
}
