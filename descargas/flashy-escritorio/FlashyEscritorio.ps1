# Flashy Escritorio · Pro Video JSRHG
# Abre a Flashy en la compu. Se cierra desde el iconito de Flashy al lado del reloj.
$carpeta = Split-Path -Parent $MyInvocation.MyCommand.Path
# esconder la ventana negra (Flashy queda en la pantalla y en el iconito al lado del reloj)
$Host.UI.RawUI.WindowTitle = 'Flashy Escritorio - no cerrar'
Add-Type -Name Ventana -Namespace Consola -MemberDefinition '[DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow(); [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);'
[Consola.Ventana]::ShowWindow([Consola.Ventana]::GetConsoleWindow(), 0) | Out-Null
try {
    Add-Type -Path (Join-Path $carpeta 'FlashyEscritorio.cs') -ReferencedAssemblies System.Windows.Forms, System.Drawing, System.Web.Extensions
    [FlashyEscritorio]::Run($carpeta)
} catch {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show("Flashy Escritorio no pudo abrir.`n`n" + $_.Exception.Message, 'Flashy Escritorio') | Out-Null
}
