; =====================================================================
; Midea Downloader Windows Desktop Installer Script
; Compiler: Inno Setup 6.0+ (https://jrsoftware.org/isinfo.php)
; =====================================================================

#define MyAppName "Midea Downloader"
#define MyAppVersion "1.0.0-RC1"
#define MyAppPublisher "Midea Group"
#define MyAppURL "https://midea-downloader.local"
#define MyAppExeName "MideaDownloader.exe"
#define MyAppAssocName "Midea Backup File"
#define MyAppAssocExt ".midea"
#define MyAppAssocKey "MideaDownloader.AssocFile"

[Setup]
; App ID uniquely identifies this application in the system
AppId={{6D04FD1C-45A4-41D1-9D04-46E224E0BB93}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppName}
ChangesAssociations=yes
DisableProgramGroupPage=yes
LicenseFile=..\assets\license\license.txt
; Save output installer to /build/installer folder
OutputDir=..\build
OutputBaseFilename=MideaDownloader_Setup
SetupIconFile=..\assets\icons\app.ico
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

; Support dual per-user (no admin required) or administrative install
PrivilegesRequiredOverridesAllowed=dialog commandline
DefaultGroupName={#MyAppName}

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked
Name: "startupicon"; Description: "Start Midea Downloader with Windows"; GroupDescription: "Windows Startup Options:"; Flags: unchecked

[Files]
; Primary Electron or packaged executable and bundle
Source: "..\dist\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; Core Engine Pre-requisites/Binaries
Source: "..\storage\bin\*"; DestDir: "{app}\bin"; Flags: ignoreversion recursesubdirs createallsubdirs onlyifdoesntexist

[Registry]
; Register .midea file associations for backup restorations
Root: HKA; Subkey: "Software\Classes\{#MyAppAssocExt}\OpenWithProgids"; ValueType: string; ValueName: "{#MyAppAssocKey}"; ValueData: ""; Flags: uninsdeletevalue
Root: HKA; Subkey: "Software\Classes\{#MyAppAssocKey}"; ValueType: string; ValueName: ""; ValueData: "{#MyAppAssocName}"; Flags: uninsdeletekey
Root: HKA; Subkey: "Software\Classes\{#MyAppAssocKey}\DefaultIcon"; ValueType: string; ValueName: ""; ValueData: "{app}\{#MyAppExeName},0"
Root: HKA; Subkey: "Software\Classes\{#MyAppAssocKey}\shell\open\command"; ValueType: string; ValueName: ""; ValueData: """{app}\{#MyAppExeName}"" ""%1"""
Root: HKA; Subkey: "Software\Classes\Applications\{#MyAppExeName}\SupportedTypes"; ValueType: string; ValueName: ".midea"; ValueData: ""

; Optional Startup registry key if task selected
Root: HKA; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "MideaDownloader"; ValueData: """{app}\{#MyAppExeName}"" --startup"; Flags: uninsdeletevalue; Tasks: startupicon

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[Code]
function InitializeSetup(): Boolean;
begin
  // Diagnostic binary pre-flight confirmation check placeholder
  Log('Verifying installation dependencies and target folder environment...');
  Result := True;
end;
