Attribute VB_Name = "CommissionRules"
Option Explicit
' Synthetic reference for valid, non-negative amounts only.
Public Function Commission(ByVal premium As Currency, ByVal ratePct As Currency) As Currency
    Commission = Application.WorksheetFunction.Round(premium * ratePct / 100, 2)
End Function
