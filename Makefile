remoteBuildAAB:
	@powershell -NoProfile -ExecutionPolicy Bypass -File scripts/remote-build.ps1 -Profile production -Message "$(message)"