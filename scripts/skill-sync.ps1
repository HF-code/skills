<#
.SYNOPSIS
    Keep this repo and the local CodeBuddy skills directory in sync through NTFS directory junctions.

.DESCRIPTION
    The repo is the single source of truth. For every skill registered as "synced" in skills.json,
    this script creates a junction at <skillsRoot>\<name> pointing to <repo>\<name>.
    A junction is not a copy: both paths resolve to the same files, so editing on either side is
    instantly visible on the other one. No sync job, no conflict, no drift.

    Skills that CodeBuddy ships itself (built-in / marketplace / plugin packages) are listed under
    "ignored" in skills.json and are never linked, moved or deleted.

.PARAMETER Action
    status  Report the link state of every registered skill (default).
    scan    Classify every directory inside skillsRoot (link / registered / ignored / candidate).
    link    Create the missing junctions for registered skills.
    adopt   Move a real directory from skillsRoot into the repo, then replace it with a junction.
    unlink  Delete the junction only; the repo copy is kept.

.EXAMPLE
    pwsh -NoProfile -File scripts/skill-sync.ps1 status

.EXAMPLE
    pwsh -NoProfile -File scripts/skill-sync.ps1 adopt tapd-bugfix-workflow gen-project-docs

.EXAMPLE
    pwsh -NoProfile -File scripts/skill-sync.ps1 link
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [ValidateSet('status', 'scan', 'link', 'adopt', 'unlink')]
    [string]$Action = 'status',

    [Parameter(Position = 1, ValueFromRemainingArguments = $true)]
    [string[]]$Name = @(),

    [string]$Registry,

    # adopt only: when the repo already holds a copy, back up the local folder and keep the repo version.
    [switch]$Force
)

$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $PSScriptRoot
if (-not $Registry) { $Registry = Join-Path $RepoRoot 'skills.json' }
if (-not (Test-Path -LiteralPath $Registry)) { throw "registry not found: $Registry" }

$Cfg = Get-Content -LiteralPath $Registry -Raw -Encoding UTF8 | ConvertFrom-Json
$SkillsRoot = [Environment]::ExpandEnvironmentVariables($Cfg.skillsRoot)
$Synced = @($Cfg.synced | Where-Object { $_ })
$Ignored = @($Cfg.ignored | Where-Object { $_ })

function Get-NormalizedPath {
    param([string]$Path)
    try { return [System.IO.Path]::GetFullPath($Path).TrimEnd('\') } catch { return $Path }
}

function Get-PathKind {
    param([string]$Path)
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    if ($null -eq $item) { return 'Missing' }
    if ($item.LinkType) { return 'Link' }
    return 'Directory'
}

function Get-PathTarget {
    param([string]$Path)
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    if ($null -eq $item -or -not $item.LinkType) { return $null }
    $target = @($item.Target)[0]
    if (-not $target) { return $null }
    return Get-NormalizedPath $target
}

function New-SkillJunction {
    param([string]$LinkPath, [string]$TargetPath)
    $parent = Split-Path -Parent $LinkPath
    if (-not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
    New-Item -ItemType Junction -Path $LinkPath -Target $TargetPath | Out-Null
}

function Remove-SkillJunction {
    param([string]$Path)
    # Directory.Delete on a reparse point removes the link itself, never the target content.
    [System.IO.Directory]::Delete($Path, $false)
}

function Save-SyncedList {
    param([string[]]$Names)
    $Cfg.synced = @($Names | Where-Object { $_ } | Sort-Object -Unique)
    ($Cfg | ConvertTo-Json -Depth 6) | Set-Content -LiteralPath $Registry -Encoding UTF8
}

function Get-SkillState {
    param([string]$SkillName)

    $repoPath = Join-Path $RepoRoot $SkillName
    $linkPath = Join-Path $SkillsRoot $SkillName
    $repoKind = Get-PathKind $repoPath
    $linkKind = Get-PathKind $linkPath

    if ($repoKind -eq 'Missing') { return 'MISSING_REPO' }
    if ($linkKind -eq 'Missing') { return 'NOT_LINKED' }

    if ($linkKind -eq 'Link') {
        $target = Get-PathTarget $linkPath
        if ($target -and $target -ieq (Get-NormalizedPath $repoPath)) { return 'OK' }
        return 'WRONG_TARGET'
    }

    return 'REAL_DIR'
}

if (-not (Test-Path -LiteralPath $SkillsRoot)) {
    throw "skills root not found: $SkillsRoot"
}

switch ($Action) {

    'status' {
        $rows = foreach ($skill in $Synced) {
            $state = Get-SkillState $skill
            $note = switch ($state) {
                'OK'             { '' }
                'NOT_LINKED'     { 'run: link' }
                'REAL_DIR'       { 'run: adopt' }
                'WRONG_TARGET'   { 'points elsewhere' }
                'MISSING_REPO'   { 'not in this repo' }
            }
            [pscustomobject]@{
                Skill = $skill
                State = $state
                Note  = $note
            }
        }
        $rows | Format-Table -AutoSize
        $bad = @($rows | Where-Object { $_.State -ne 'OK' }).Count
        if ($bad -eq 0) { Write-Host "All $($Synced.Count) registered skill(s) linked." -ForegroundColor Green }
        else { Write-Host "$bad of $($Synced.Count) registered skill(s) need attention." -ForegroundColor Yellow }
        break
    }

    'scan' {
        $dirs = Get-ChildItem -LiteralPath $SkillsRoot -Directory -Force | Sort-Object Name
        $rows = foreach ($dir in $dirs) {
            $skillName = $dir.Name
            $kind = if ($dir.LinkType) { 'Link' } else { 'Directory' }
            $hasSkillFile = Test-Path -LiteralPath (Join-Path $dir.FullName 'SKILL.md')

            $bucket = if ($kind -eq 'Link') { 'link' }
                      elseif ($Synced -contains $skillName) { 'registered' }
                      elseif ($Ignored -contains $skillName) { 'ignored' }
                      elseif ($hasSkillFile) { 'candidate' }
                      else { 'non-skill' }

            [pscustomobject]@{
                Name    = $skillName
                Kind    = $kind
                Bucket  = $bucket
                SKILLmd = $hasSkillFile
                Target  = $(if ($kind -eq 'Link') { Get-PathTarget $dir.FullName } else { '' })
            }
        }

        $rows | Sort-Object Bucket, Name | Format-Table -AutoSize

        $candidates = @($rows | Where-Object { $_.Bucket -eq 'candidate' })
        if ($candidates.Count -gt 0) {
            Write-Host "`n$($candidates.Count) unclassified skill folder(s) - say which ones are yours:" -ForegroundColor Yellow
            Write-Host ("  adopt : pwsh -NoProfile -File scripts/skill-sync.ps1 adopt " + (($candidates | Select-Object -First 3).Name -join ' '))
            Write-Host "  ignore: add the name to the 'ignored' array in skills.json"
        }
        break
    }

    'link' {
        $failed = 0
        foreach ($skill in $Synced) {
            $repoPath = Join-Path $RepoRoot $skill
            $linkPath = Join-Path $SkillsRoot $skill
            $state = Get-SkillState $skill

            switch ($state) {
                'OK'           { Write-Host "  ok       $skill" -ForegroundColor DarkGray }
                'NOT_LINKED'   {
                    New-SkillJunction -LinkPath $linkPath -TargetPath $repoPath
                    Write-Host "  linked   $skill -> $repoPath" -ForegroundColor Green
                }
                'REAL_DIR'     {
                    Write-Host "  skipped  $skill (real folder already exists, run: adopt $skill)" -ForegroundColor Yellow
                    $failed++
                }
                'WRONG_TARGET' {
                    Write-Host "  skipped  $skill (junction points elsewhere)" -ForegroundColor Yellow
                    $failed++
                }
                'MISSING_REPO' {
                    Write-Host "  skipped  $skill (not found in this repo)" -ForegroundColor Yellow
                    $failed++
                }
            }
        }
        if ($failed -gt 0) { exit 1 }
        break
    }

    'adopt' {
        if ($Name.Count -eq 0) { throw "adopt needs at least one skill name" }
        $current = @($Synced)
        $failed = 0

        foreach ($skill in $Name) {
            $repoPath = Join-Path $RepoRoot $skill
            $linkPath = Join-Path $SkillsRoot $skill
            $sourceKind = Get-PathKind $linkPath

            if ($sourceKind -eq 'Missing') {
                Write-Host "  error    $skill (not found under $SkillsRoot)" -ForegroundColor Red
                $failed++
                continue
            }
            if ($sourceKind -eq 'Link') {
                Write-Host "  skipped  $skill (already a junction)" -ForegroundColor DarkGray
                if (-not ($current -contains $skill)) { $current += $skill }
                continue
            }
            if (Get-PathKind $repoPath -ne 'Missing') {
                if (-not $Force) {
                    Write-Host "  error    $skill (already exists in repo - re-run with -Force to keep the repo copy, local folder gets backed up)" -ForegroundColor Red
                    $failed++
                    continue
                }
                $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
                $backupRoot = Join-Path $env:TEMP (Join-Path 'skill-sync-backup' $stamp)
                New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
                Move-Item -LiteralPath $linkPath -Destination (Join-Path $backupRoot $skill)
                New-SkillJunction -LinkPath $linkPath -TargetPath $repoPath
                Write-Host "  adopted  $skill (repo copy kept, local moved to $backupRoot)" -ForegroundColor Green
                if (-not ($current -contains $skill)) { $current += $skill }
                continue
            }

            Move-Item -LiteralPath $linkPath -Destination $repoPath
            New-SkillJunction -LinkPath $linkPath -TargetPath $repoPath
            Write-Host "  adopted  $skill (moved into repo, junction created)" -ForegroundColor Green
            if (-not ($current -contains $skill)) { $current += $skill }
        }

        Save-SyncedList -Names $current
        Write-Host "Registry updated: $Registry"
        if ($failed -gt 0) { exit 1 }
        break
    }

    'unlink' {
        if ($Name.Count -eq 0) { throw "unlink needs at least one skill name" }
        foreach ($skill in $Name) {
            $linkPath = Join-Path $SkillsRoot $skill
            if ((Get-PathKind $linkPath) -eq 'Link') {
                Remove-SkillJunction $linkPath
                Write-Host "  unlinked $skill" -ForegroundColor Green
            }
            else {
                Write-Host "  skipped  $skill (not a junction)" -ForegroundColor DarkGray
            }
        }
        break
    }
}
