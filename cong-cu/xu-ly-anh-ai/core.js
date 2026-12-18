/* Lõi xử lý ảnh: tìm logo Gemini, khôi phục điểm ảnh, đóng gói ZIP.
   Mặt nạ logo (MASK_PNG): xem GIAY-PHEP-BEN-THU-BA.txt */
(function (root) {
  'use strict';
  var MASK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAIAAABt+uBvAAAfrElEQVR4nJV9zXNc15Xf75zXIuBUjG45M7GyEahFTMhVMUEvhmQqGYJeRPTG1mokbUL5v5rsaM/CkjdDr4b2RqCnKga9iIHJwqCyMCgvbG/ibparBGjwzpnF+bjnvm7Q9isU2Hj93r3nno/f+bgfJOaZqg4EJfglSkSXMtLAKkRETKqqRMM4jmC1Z5hZVZEXEylUiYgAISKBf8sgiKoqDayqIkJEKBeRArh9++7BwcHn558/+8XRz//30cDDOI7WCxGBCYCIZL9EpKoKEKCqzFzpr09aCzZAb628DjAAggBin5UEBCPfuxcRiIpIG2+On8TuZ9Ot9eg+Pxt9+TkIIDBZL9lU/yLv7Czeeeedra2txWLxzv948KXtL9WxGWuS1HzRvlKAFDpKtm8yGMfRPmc7diVtRcA+8GEYGqMBEDEgIpcABKqkSiIMgYoIKQjCIACqojpmQ+v8IrUuRyVJ9pk2qY7Gpon0AIAAJoG+8Z/eaGQp9vb2UloCFRWI6igQJQWEmGbeCBGI7DMpjFpmBhPPBh/zbAATRCEKZSgn2UzEpGyM1iZCKEhBopzq54IiqGqaWw5VtXAkBl9V3dlUpG2iMD7Yncpcex7eIO/tfb3IDbu7u9kaFTv2Xpi1kMUAmJi5ERDWnZprJm/jomCohjJOlAsFATjJVcIwzFgZzNmKqIg29VNVIiW2RkLD1fGo2hoRQYhBAInAmBW/Z0SD9y9KCmJ9663dVB8o3n77bSJ7HUQ08EBEzMxGFyuxjyqErwLDt1FDpUzfBU6n2w6JYnRlrCCljpXMDFUEv9jZFhDoRAYo8jDwMBiVYcwAYI0Y7xuOAvW3KS0zM7NB5jAMwdPR/jSx77755ny+qGqytbV1/fr11Oscnph+a1PDqphErjnGqqp0eYfKlc1mIz4WdStxDWJms8+0IITdyeWoY2sXgHFalQBiEClctswOBETqPlEASXAdxzGG5L7JsA/A/q1bQDEkAoAbN27kDbN6/1FVHSFjNyS3LKLmW1nVbd9NHsRwxBCoYaKqmpyUREl65IYzKDmaVo1iO0aEccHeGUdXnIo4CB+cdpfmrfHA5eVlEXvzdNd3dxtF4V/39/cFKujIJSIaWMmdReqFjGO2ZpaCUGRXc1COvIIOhbNL3acCQDb2Es5YtIIBI3SUgZw7Ah1VBKpQmH0RlCAQ81noVd16UnKMpOBa93twRbvx9t5ivnC1MQ4Rwaxsd7eyu36wUQzkxDMxmd9Rl6uxyaU+du6/sEBERkMrUmSgY97DyGN7pwlc4UqUuq1q0Cgi6LlrHtY0yNQnv5qMZ/23iHexf/OmhXr5ajZycHC/oklqsT1BAYK1lxy/RtCUNphW0uDCZUdJP3UBCgAwmEYVoiEBmyBEauFJ0w4JnGdWSvCHJHK5TimY3BW5hUqNnoxpNkYiWuzM927sdWakjUfXd3cX83mMzBVcRaAGgo0wOA5YvGZdiMjo5sZEA4NLMK2SKAZpumZDViWMgBjgFoHXq0p7YpberAgA5iC0iMgF7r4fKX/nZDSmqvfu3attrne0f+tWCsmxdhhSlao/yp5SkZkpoj6dtN/rshANptFVfZgtsHAJSKYmREqkDNWxSYM5GjWvpIAoGIJIgkR1lPBrEQCqQiwzM91G+ACGYLHz+q39W5UlTkC5c/f2nWvXrjnQBLKk3WlkdqRQESIGKPwdjxp4Fw4XmaVYKKUQqKE+GEqw4COIIZHwYqkpqtpsLeJOs50ItFpgYoJJL1Dl74lEoobLChbqARiGYX9/XzHV3OzU/tza2rp7925VE44rlcJlTi2VqcplXWeQMfVTmg63Cak+UIIXVQXzbHAzjywnHhsQTtSkoapE3GJiu6Tpp/VYs1PjkcHBl+c7+/v7BKoaQ2SOCCDNb27fuX1t65qJmgYWBIIw0eDphRJM8lr426ROMABSQs3FwAB5EDMMM+ZZlXc+gprFQDnMm2salYFGdQEosU+2aFmuMdX+ybdM8kb3/YP788WihUONJiViTVgnbG9/6c7du0Q0ljCKIoJvFBY3VEU2USuQELdMkJhNhKZiGmlTY5CZTyZyImLGLlBNpRUikKmRB2/mHUM7Mj50iYWXcUMI6YmKBX47Ozs3b36jKg4oYgKFNUupWap3bt+Z7+xYDigiSiygcRyppNkM0lHM1ZICMjJUVCz4NtlbVcfZqgohHaEQwUgtlyoYJ9KKT6lKIpLp/LpbMV3wBKIm0OKZoaq/raOM/3qJgkQUEj44OLCRh4ynvjLU2f/c3tp68OBBakcx2FYkMDmJiNmIB3PULjT1j7ciQKnxXQ2UeBgYUHMzAEQvFSNYlYQwQFrEGVA1dE2IQERMAgMEYjCRDzPPKmX2+e0be/vfuBkKktgIoqaGwbMmmL29vTff3I1xewUqC0Cq5nOK6TFqrquqyqoOUi11hPnZsUV8FLHiQAxRRoG0asNExMNg+XdVv57TbQAWR4hLz6Dh0kJEVU0LB/BO6MJEObuakY2td3Hvfvfd7e1t6omMyAUAtBaOyxUm1hHfY5NbwBClC2Sg51qmYJANzx2JjtAxogZk7uspj3PNQx6DYCJmmmkEqESkKqZlKfaDeweL+VxrvFwGktwBoAnU4c4W88X9gwNS8TqBR+3+UGW4KQcR7GGyorcIhyKnETAzgxkDqZKKoZiqZNbUkm/K8K5wfRIUVAiotfcUiKpSqwB6Vqnq6PPVr3713r17zfLXL+rvR9ICdSC/ffvO7u51J52b+mdklLDNnNoRH/q6lUZoHmQjm2UmzUpGhElehIZ0fHE8F4XoQDOGFRXJ80e28iKrEmGQEYl/RMqzGZhFHC/mX955/72/s8jMR7+RR21U8bV9DA159913t7f/HdEAZVI2s4o40Avno14Gs9j9aY1CGth7nsjMEX+LYIQQKUcVqahAKkhyN0EhYajoUfMpLWpwf+/Ba7mDg4OD+c7CzCgUr5MwjCkGF9IqCl0pjTBfLL77ne8YiQ0uu8C6hdfVRWRMv24Wlo4F9Gg+Q0RliqMRMdjT1fWYfKxCmDcBj1kAWADmwAYmZfMCYFXC3x7cu7l/s3aSvxQgTutWr5umi4sPYWoAsHdj787f3CZS1bFiykAzCBGxjKo0jIFKqqPIZdR61GZZmBkggM39JdYyD9mmiLAqVDDhKFFXh88Xwr6iqoQWQVRWpg4CgOj169cP7h1URdCsKJKDVGOcexxMwoCJur3zzjtvvvlmEWpTZx3B/BplfBQSjVG0cC+RyzNEbSqGzPtIiSnQziom7AVgcJ+2mYoSaPAqTxbx3PGJVtS3Mtt8/vr7f/felWijUFFMHFpGiRWzC2Db9f7777/++rwW5y/FFEqho1uHKBMDnGhrHj39jE8ujqqqIMdsq4VZENfGU6UBQGS0e7XMXJ9J866/VTNphkB3dnYePny4tbVV360aMf1btUEzrX3f5+vb29sPH364mM9TZw1rndpWq3HK1wsAOQoeuijRO7Q2lUSQDlut7mPqbNZYp5KJyGZfqjVx5Htl1ghgnr8+//B7Hy4WiylrvK3yO3lAoLCyyENexdT54vXvffi9+Zd3krzWPCmjhoJUw+6cNVNVUlYlJcEwad7wNN8n8vpGIr/VSqg9AAf5Rk1KI8DbMkVsb29/+DC4c7U77741gK55WSIRNXY2ZbTocbH44IMPtra2mNnTV3fBha/FRyNYv0mp1+4ARAOriAXDSqIK5kEtrFQwD5k0O/sJsNS5xARtxYUCTPPXd95/7/2v/sc3oo/SNSHgxP5qk/QETy+d1sI4f4DQyiB5RwFguVz94B9+sFwumVkuPd2hCBpVRxXYDGiUotlm7pQ8MRAoiAY0F6SjqcXANjBVtaUtEQwrs8fvlgTGMwT48pc6Z5D8ev311x9++HA+n1OIpDGIHEpy6M6g6uJTa6x8BlKrqCO8WyffxrXVavXo0aPVapVZVap/zBrYSNtnJWmCV62fAZByA+nIGxiIUiBskYy7ZGtLCb5GoiS3KOoa3FkAJXGpHrrVEBUTPbcgsY83jF+K9dpspmz+13w+//Dhhzs7O4YGCYh1MqrhdLzV1i6VycUasvgaEcN80ybEjBUNHDBkDnxQ7bhjgsolI2+99dZ77723tbUVaw7Mhf8lFxUdydBR+/trPKJ4CsD5+fnHH398dnZm34dTK1ojwp57kJJHaomzFafYqoLD7Jqqyviv5iOTQV3oSMX02yxeV/S8fef2tx98GxvB7y+6NvJigkf9Y+Ytar+Hh4eHP3uao1ARtnRd1Tz1RschyGURREQDzVSViGeqHllVDVJV046CTVZAaBUr++e1115799139/b2/oIB/5nf+3dmlpFuxFfUMwW9ChyfHB8+fbparXzsANEACKACxxq7HD3JEk57nckKzRRrEOr0rk+o2qPsXPeyb/gvr5Ardnd3v/Pud82dV/q6QeJP8GjKkfyNeHddg9Y4st77arX64ccf/f73v4cID1CBxMIdtizMWSMI7xzYxMmBzFAasqShWdBd4uP2GoBr167dPzi4fefOnzvsyajSneczsAC8Wk7vuSjuqm7UoI3COPzZ039+eig2HUDwWg+8dgxEEkIWqDqDEJ6deDYQKcTr8LGMzCbsWwJBRKphVord3d3vfue788V8M3HNbVOSEXyJxyYMqhxZG2TXxeSP3g9ufHH1cvlPT56cnp5G+JmFSDe9EqmIGVchakDeyuds2seZyTyOl4AHkPOdnQcPvr1344ZFfH0E6ExxRhRV8BrN1CG194nR0qwW9BbDqdwpZjjVIwoaqvYRYKj0yeHy5UvYmuVSFOw6goeOnq/Nrr3WKo9j1ZqWyAhGAFuvbd+9e/f2ndvb29ubHA2Zs82eJpy6Mthr/KXmrjc/ENyZ3J+E6Y2hrsDEbfAnJ8efHD5dLpdMM1UFCW2EToB8RqPN0rj9ZyUo37y2de3u3Tt3bt/1GOcV+l+tqR+AM+iqd5uou/rQn8GgK9halcsTDn9/uVwdnxwf//JfVqsVD6gFE9iyX26RdHPtlkZYSgHAErSdxfyb3/zm7dt/s7W1vWlkV4/zFWpy1firt9qoTVfx6CpyOvPsX1aAcHJ8cnh4uFqtmFnkkpkrr+CxDDvuGu6kHu2++ebBwf3d67vxKLDuNeqw1z3OVfHeK4Zn6sCEUcG2WGYtpvuL4tA1oytNOGT/6lenJycnn356CkDEc4OEFwJ7+AdAFbu71/f29m7d2u9UpoYnVw3sFXrRkRufuupUfEFrjVwdBF3ZC2LsiKrAelSl3TvM/Ic//OHs7Ozk5P+enZ3lYigzMWxtbb99Y+/69et7e3tXmhKV1oMEb4XNvF2DpgBUjSX5EP62Mah5/U2hzSsYtNFsJ8C0Rnx8pUmMmkmKrlarFy/Onj9//tvf/na5XNKd/3rnwTsPGgUdCnh+0cF87SZ1ta2gaBR2JE/AuwsCE8ZfwQWahpT55JW2TNMQqQ6qNexfhKQ6Mf/0pz/lO7dbKFwmgaxbLVyaEFy7105lJhFyzyqvJKxHwGVSrNKdXXR8mejZ5FnP4LXeL2sl2jYDiqmaYE0Tvjnxe/fuzba3m02VMnCIND53I6qmUc1nSjQBWise6WiNYi39IZEh6JtyhLLmuHZV9TRnIvF6amqngGZPhgzkAiZE+wbJpIrPzy/48OnTJpM1BEAKk6b369gmH6+6GXpBU4doItA11KgtaNPojV2o1yK5GW8PfOtXgE+17q7jo6NnRAN/5Stf+ev/8Fdf//rXd3enm0omUeYr/Nhffl0BORT68oqoEuXVDS5s7ZWNnNoI4UrnFxfPT391dnZ2enp6cXER6yBdD8fd3es3b+6/9dZb8/l8I+VY49qfc00z1Y6u9ac3RxUdmmn/cG1yveUJg7Sgftw8Pz8/Pjk+PX3+4uw3sdRHPZImanXZTMG+duNrt27t3/jaXhJxZbmno6/knzUXWwvSYClSK25c4Yw6gIdepcSb4G/DY5PnCQDOzl4cPj08++zXICLL46XlsV6Trjuw/GJV1fmXF/fv379586bfs2nDnBhZj32ok0/mX5EuUoQejJgNmPJi3aP/ycG/ysSom0FC082Li4ufPzs6OTlZLpeAwFKuEcaNnA0lWxgdjQ0gYZBqrIwQArCzmO/v79+6ub9YLCpTYOFPDuwqkitY2AjDH13hl4IxtBbLKCZhgze6ITQl0HqmQoCen58/Ozo6Ojq6uDi3u5ZmCSmJTe359AQREc+GtqJFGSQQJfKikk2ejSrMvPPvv3z//v2b+zfTrVYoVcvjwoF0SlyVCx3FmxiU4fb6yHsG1cFr90wPN63li4vznx/9/Ojo6PKLL2SSmDIJKSuRwnbrkA9zKLPPZWrQ9gXaQit7wOrQO/Odb33rW9/4L9+oGjSpARGzqnS2UEOVdW5sMCKsffEnUKWZ/BXX6enzJz958vLlS1X1FQheWeS0GFtCZ3X3WIo5+KKY5stiupaI6opMz3GZANz4z1978ODBYrFoeUKfgmX9xW+/gkEbsXnCkbU7V3iM4v+K7qxWy398/Pizz36TrwwE9X3ABoheurcimRtXaJBnEiWf4GSQ1Wvd58XmGYQ23bt3r+1n2ui101w2lUr6Ofu+KDEpg1IkhH0jU/ZuigmPnh09fXp4fn6eKzU2XsoKUQjIdkBlyZVn4c/iVkxoxzrNXL9xOdb5eHvrjTfe+OCDDyp4b2SQm6F/bgtLu2pHA/5N0L0mgA0S6Rm0XC4f//jxixdnceNKBhGR2L567eaWYRoEoJ/0aK95Md+wRpQAHmw7kACggSG6WCwODg5u7u9vcM9XaRCF9+3jvaicYN15rcfWVzDIGz09ff74x48vLi4A9FseNzNLWZNB1KHqAIqDSMLq6mDK/pmOr6Q2ly+qqsMw/Le//e8H9w4azYRalNow9+AimUxaxCsVa9KR2/Kq0Pe4vcYz4MmTJ89+8YtCrU4MPKew2h0SU6QEk4yk850oWnmtk0EEjHmmi/VRS/q5CMaM8vr16++/957PeRBitdhVCzNcI7qAux+nZ4/UsQxTEXZQdH5+/tGPPn7x4oWq5GxwQQ+NhWXJoDjxhe2Ui6G0HBPWRCTSlpo7BCkTs+olgG4e0rkZGsfJaVLVxWLx8H8+XMznyEmFcCydEoW+ELKy8cqSGLCBy0hccxnYEqHly1UObxPuCMfydj91Bc2LDTSrs/CqI2EGYFMtmOx+S2VhSUZZ4u9QLQS2A1QEwM7O3BffrYWF6YIzBdkQ2uGK53WNWzViUl2ulo++/2i5XKLUQNOOTIQiYqbEakstxRb2JINIbXkU5wrGXGmPbAgZJdcVMOl3y0Ly/M3lWJ9VEkrTMJ84Qu0WW1MutfBV7dO3+ue7y5RTAf3d73//6PuPVqsl+c4aSiKnjdTRZgUvky3/t+zUj09TmjBFNcc5W31suyL8RCHKw3B8N81yufz7//X3v/vd79aGWWq36zqbVW2DHu0fs5ps7GktjdByufqHH/zgjy//qLEsNVdC2+4dKqXV2oCtb23jL1LPq+UZlUrPRAqDc7N0ZVY04SqtfpKJEuHi4vyjH320XC2nbGj+qTXXfdW7+ahBxsq9CMqT0cvl8tH3H33++YWI5BkYuTbQ9rvVrQGq+SFsIltTtYAmFwnDViSWJasEMCnn+o/c/7O+oc46U4UgVGno9GK1XD569Gi5XPYimVgdHGK1vFt4qCV8d0ii6JuwXK3MnAVj2TuWg9dRR49gYhE086BKNVMloE1Lw/fca9jWZJ10YAqocrrpZ2RYkQAUi7EZ2u78L1qtlo8ePfr88/PKlLoDeO3qgc9/ty4pC+SE8/PzR99/9PLly/SheS5FwWYQkc2419XubaRxpd1pH0O0fQwASGEnvqgqg9HtAnEzti0yOQoiUoIyUZyhkZdt0lwtlx9/9BEZpqjz28ZNayq5XpmncFXFLJxzH/3wRy9Xf6y8HmjI0AwA0WDrEicupfQ2ilzqeGknGZF6WFwpKkd0qdoJQxOZNlQKh1/QqY1wcpiGxoJGIrx4cfbkyZP1Nifkls/Ni657Hvv+8PDwsxcv1llsM+vWRJtij73y651edeUzTCozbh5RMAqUZ4PtpFcdY3NGxKDEqcLKUKaBZmzbHdqPeZA2tl8cPXt+ejrhjmqBmG5uVpsfy3XVoYBQHP/yl08PnyLO74PFYoCq2lqvcpnDFekPb/SKDw2qJJ1c/SQT1VFVBlsK3JxixIe2/WCC9iJQ6jCrEqL98QLsx9IN7tmZ/vHx4+VyOZGSa3QN+Vro539NnOZqtfrZz35GsRLOVDt3E0a/1K3QoC4di3NrbPd4t0esrSVXEEFE2OM7AdFA4ExG1NYMeZ1ogLRtjxZIqCorsfp+USJqG/YNgFiVxM4bEugXX3zx+PHjwh7TIMkAoxO8OlxXL2aG98OPP1q+XNnhlVHbU8VIZPu8eojlmalJ4qwL2z2vY/BAea7MyGz5w8DMEWUrQCSxtb1qR9TSNFfJUnDHuCCSu+3HtSCgk7wSPvvss2fPnrW/C+iU9xqUhsdsPvjw6WGNP3PxYI58EkOPl7a6su2P7i9XpWyHSlo7jgrf9MJ22EoXCnpQBLYzUbrWc9QM2DlDMqqVckQYHnl5A/aGuK89PDy06JGyJOQA07kYNbCpnRKtVsunh/88EA/E0QsZPtr+2BybBXuqo51t1vsZCtJtpKNvs40f5pkveGYCD75OkcrG4Xq5JKk75mEiCe9U1SBIPaPoQIqIbLnkxcXF4x//GBQ1HXRtBkpXvrTf//Tkie10HscxZ2JUDZvrTrHkVAviaqSS4p1koFouS/dlHNk2/ChBMJop+k876ETJjpKFxQm2J3qwmDsxi5RFkpUAQCqx9wgqlyFJefHrs+enzwGN0zO7ALlX0XYdnxx/+umnNEQXwyw5q6o0wE5wycsLOHYOCakhDhHleYl+PlnQ7D9gUX/G9rt2WpMMrla9LoHq3aoEXC6bAmWeDRqbEYnoyZMn5+clvHY3EcoySU0IAA4/+aSBURwYpKWGV0liP/CttNLTHF4vM7/UJQGVPd0A2zG/REqkdi6inT4QN4nIj5AzjTBtyvOk1eq4QhAdiAEWOy3DXBwx+dFhY+44U8Ly5erZs6OOhZG71KSMfFETjk9OVqs/QuPssHIsj/q2d/LN3d6bbXGiyBNINY7osfMa1N8gZtsCh/YT3AQrnNNpqE2iVV9SPnX/Uy1RZ0K/rlP+LkesF/WaOvNL7Jm69vhj7S2Xq6dPn5psiwV1dfjCL53NZgapWYGwr7rTZXoie4WX2jjXpzUOJwzAUyUZ9dJ0x2S1TpOI5L4FirMw86AuWPBZKl7G988vzn9+dGQG1ZG9hkLHx79cLv+/siprFKFaO86XEYhzPBKnS17aVMPxxVro9mQ0r+L+SkeCdBhERDU7GwbWmKrLYwZrpBCPDQlSE1fIE9nUkA84enbUIdHkCh6d/Mux1vSvBPf5mW2XUwQ1Odqr9LoqeK24Z+SVLbTxiHSFIiWMowBkx1dmKXNUyd0L1p4hgB/22icc4eDayKwr1ZGBL87PjwyJJl6rGNrxyfFqtWImUmYvALIhZh9JiOrY7acFkba9uDl7wxgMNEnZbFbgAbMQyI9pkIx789gYSz1aME7M5Afx+AL9DZYfR12lrDJCSe5svPKb4+NjoAt2Jn8eHh5WfcmcK1WDqK3+Sl02SiZHLayTRJlzAwrGpm85lMrYDFX4nP5ovPAT4jTP/kIjCAZAZZ6kqnRV2u6ID3CcKc4vly9fnL3oyon+Mgg4PT19+XIVMS6SNZE65MYJrsgdWqyqY0bYSR5EGWTxkZNqft1nt9rJs65B9kdh9rQqmNdEbtXOq21TXwN2ppe0oz4J4JNPPuk1p0XVx8fH6TRblWf0//7AQJB51o7RXkvNxnL8Y3XKG7V7ctOMI3IQ0ZhBHcAzRVffWX/Z74jmUXTrWFjY5xFtHMLWziFSwovffHZ+cR4ZmbMGhOVydfr/Ts1DEClIBaPIZZFfqFU4xzykzjggInZOq/HOUQk6qV4nUJLC4MlwygWAUB8ugOLlPO6CgGwxFSo9yEQyhcrW/bpw0iKOT46zn+AQXrx4kTcA+LKuiVeMRLQ5nYghM5LOqvNGEebYs5HJk8FysjMiRxHBCBKCHUQIAH7y+ERFs3UpR20nFjYbDIBnxH9+ArZKQtJ6evo8JZpx0Mnx/4Hk+fmceUGG4wz1gmHQlrGPqsLOktI4KiKQiJllHHWU/CFVHS8l0heL4DJA4RSy/VscZ5V2A51kSnLBGjUFro4jPgAS/jGqSxM3d3Z2dn5+UaeqV6vl2dlZfdi/KuR5Hk1NHimk6jqqXsOKpakvDg5O8ETq4cVKZEl21LglbDqa9O0ANCOl7vSdzWZZu0SEHhmJ+JKPPINXAIniKwXeNBPW0+e/qkHlr399FosuOs/o+Q3Zrv8WYRANFHBhg7RgbRgGK/INQwisnAOJQC6jqtkBtUUZXcmiqFLnsCYHu6U2orr52NTpZxFwpyP5n3mkVKuSEuHs12f1zumnz52zExQzhBRHfrMA0qYmteWkTbU7T7o9Foe4V12bqN5MR2Do4y772ghXVgiYRUfyVRCggWNWgDRiVq0g2tkp217+MtfsJ+ygDOn09LQG0L/77W+pLSrxBIIpAMGgnAReEgUgtovFqLLsUMNSfAkCQ3IFK1GS6px3LhtIj83iiHydXWVt8wHBzDijwqcE8j9eco+WI1ZLm6zM7RP2Whxfrzit34svzn/ykyfLPyzPz8+f/OTJ6uVLNLrF9qsbd2owXSWan6U73q47YXrioeqVEF4fBvBvwZvfB2giLLAAAAAASUVORK5CYII=';
  var M = 96, mask = null;

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function loadMask() {
    if (mask) return Promise.resolve(mask);
    return new Promise(function (ok, fail) {
      var img = new Image();
      img.onload = function () {
        var c = canvas(M, M), x = c.getContext('2d');
        x.drawImage(img, 0, 0);
        var d = x.getImageData(0, 0, M, M).data, m = new Float32Array(M * M);
        for (var i = 0; i < m.length; i++) m[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255;
        mask = m; ok(m);
      };
      img.onerror = fail;
      img.src = MASK_PNG;
    });
  }

  /* Vẽ mặt nạ cỡ s, góc trái trên đặt tại (fx, fy) lẻ điểm ảnh, vào ô n x n */
  function renderMask(n, fx, fy, s) {
    var out = new Float32Array(n * n), k = M / s, q = Math.max(1, Math.min(4, Math.ceil(k))), inv = 1 / (q * q);
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var sum = 0;
      for (var a = 0; a < q; a++) for (var b = 0; b < q; b++) {
        var v = (r - fy + (a + .5) / q) * k - .5, u = (c - fx + (b + .5) / q) * k - .5;
        if (u < -.5 || v < -.5 || u > M - .5 || v > M - .5) continue;
        u = Math.max(0, Math.min(M - 1.001, u)); v = Math.max(0, Math.min(M - 1.001, v));
        var iu = u | 0, iv = v | 0, du = u - iu, dv = v - iv, p = iv * M + iu;
        sum += (mask[p] * (1 - du) + mask[p + 1] * du) * (1 - dv) + (mask[p + M] * (1 - du) + mask[p + M + 1] * du) * dv;
      }
      out[r * n + c] = sum * inv;
    }
    return out;
  }

  function grayOf(img) {
    var d = img.data, g = new Float32Array(img.width * img.height);
    for (var i = 0, p = 0; i < g.length; i++, p += 4) g[i] = .299 * d[p] + .587 * d[p + 1] + .114 * d[p + 2];
    return { w: img.width, h: img.height, g: g };
  }

  /* Thu nhỏ theo hệ số f bằng trung bình vùng (bảng tổng tích luỹ) */
  function shrink(src, f) {
    var W = src.w + 1, S = src.sat;
    if (!S) {
      S = src.sat = new Float64Array(W * (src.h + 1));
      for (var y = 0; y < src.h; y++) for (var x = 0, t = 0; x < src.w; x++) { t += src.g[y * src.w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + t; }
    }
    var w = Math.floor(src.w / f), h = Math.floor(src.h / f), o = new Float32Array(w * h);
    for (var r = 0; r < h; r++) {
      var y0 = Math.round(r * f), y1 = Math.max(y0 + 1, Math.min(src.h, Math.round((r + 1) * f)));
      for (var c = 0; c < w; c++) {
        var x0 = Math.round(c * f), x1 = Math.max(x0 + 1, Math.min(src.w, Math.round((c + 1) * f)));
        o[r * w + c] = (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) / ((y1 - y0) * (x1 - x0));
      }
    }
    return { w: w, h: h, g: o };
  }

  /* So khớp theo hướng viền (gradient) nên không bị màu nền đánh lừa */
  function grads(I) {
    if (I.gx) return; var N = I.g.length, w = I.w; I.gx = new Float32Array(N); I.gy = new Float32Array(N);
    for (var y = 1; y < I.h - 1; y++) for (var x = 1; x < w - 1; x++) { var i = y * w + x; I.gx[i] = I.g[i + 1] - I.g[i - 1]; I.gy[i] = I.g[i + w] - I.g[i - w]; }
  }
  function ncc(I, x, y, T) {
    grads(I);
    var dot = 0, e = 0, base = y * I.w + x;
    for (var k = 0; k < T.n; k++) { var p = base + T.r[k] * I.w + T.c[k], a = I.gx[p], b = I.gy[p]; dot += a * T.ax[k] + b * T.ay[k]; e += a * a + b * b; }
    return e < T.n * 4 ? 0 : dot / Math.sqrt(e * T.e);
  }
  function template(n) {
    var m = renderMask(n, 0, 0, n), T = { r: [], c: [], ax: [], ay: [], e: 0, n: 0 }, r, c, every = n > 60 ? 2 : 1;
    for (r = 1; r < n - 1; r++) for (c = 1; c < n - 1; c++) {
      var i = r * n + c, ax = m[i + 1] - m[i - 1], ay = m[i + n] - m[i - n], z = ax * ax + ay * ay;
      if (z < .0016 || (r + c) % every) continue;
      T.r.push(r); T.c.push(c); T.ax.push(ax); T.ay.push(ay); T.e += z; T.n++;
    }
    return T;
  }

  /* Sai số viền: gỡ logo với độ đậm g rồi đo độ gãy còn lại dọc viền ngôi sao */
  function edgeCost(I, p, gap) {
    gap = gap || 2;
    var m0 = gap > 2 ? gap : 1, x0 = Math.floor(p.x) - m0, y0 = Math.floor(p.y) - m0, n = Math.ceil(p.s) + 2 * m0 + 1;
    if (x0 < 0 || y0 < 0 || x0 + n > I.w || y0 + n > I.h) return Infinity;
    var a = renderMask(n, p.x - x0, p.y - y0, p.s), b = new Float32Array(n * n), i, r, c, neg = 0;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
      i = r * n + c; var al = Math.min(.95, a[i] * p.g);
      b[i] = (I.g[(y0 + r) * I.w + x0 + c] - 255 * al) / (1 - al);
      if (b[i] < 0) neg += b[i] * b[i];
    }
    var num = 0, den = 0;
    for (r = 0; r < n - gap; r++) for (c = 0; c < n - gap; c++) {
      i = r * n + c;
      var wx = Math.abs(a[i + gap] - a[i]), wy = Math.abs(a[i + gap * n] - a[i]);
      var dx = b[i + gap] - b[i], dy = b[i + gap * n] - b[i];
      num += wx * dx * dx + wy * dy * dy; den += wx + wy;
    }
    return num / (den || 1) + neg / (n * n);
  }

  function fit(I, p) {
    var cur = { x: p.x, y: p.y, s: p.s, g: .6 }, best = Infinity, g;
    for (g = .2; g <= 1.15; g += .05) { var k = edgeCost(I, { x: p.x, y: p.y, s: p.s, g: g }); if (k < best) { best = k; cur.g = g; } }
    var st = { x: .5, y: .5, s: 1, g: .05 };
    for (var round = 0; round < 24 && st.x > .05; round++) {
      var moved = false;
      ['x', 'y', 's', 'g'].forEach(function (key) {
        [-1, 1].forEach(function (sg) {
          var t = { x: cur.x, y: cur.y, s: cur.s, g: cur.g };
          t[key] += sg * st[key];
          if (key === 's') { t.x -= sg * st.s / 2; t.y -= sg * st.s / 2; }
          if (t.g < .15 || t.g > 1.25 || t.s < 14) return;
          var v = edgeCost(I, t);
          if (v < best - 1e-6) { best = v; cur = t; moved = true; }
        });
      });
      if (!moved) { st.x /= 2; st.y /= 2; st.s /= 2; st.g /= 2; }
    }
    cur.cost = best;
    cur.raw = edgeCost(I, { x: cur.x, y: cur.y, s: cur.s, g: 0 });
    return cur;
  }

  /* near: điểm người dùng bấm trên ảnh, nếu có */
  function detect(ctx, W, H, near) {
    var min = Math.min(W, H), R = Math.round(Math.max(Math.min(min, 260), Math.min(680, min * .28)));
    var ox = W - R, oy = H - R;
    if (near) {
      R = Math.round(Math.min(min, Math.max(160, min * .2)));
      ox = Math.max(0, Math.min(W - R, Math.round(near.x - R / 2))); oy = Math.max(0, Math.min(H - R, Math.round(near.y - R / 2)));
    }
    var I = grayOf(ctx.getImageData(ox, oy, R, R)), T0 = 24, T = template(T0), hits = [];
    var lo = Math.max(18, min * .022), hi = Math.max(60, Math.min(200, min * .13));
    for (var s = lo; s <= hi; s *= 1.13) {
      var f = s / T0; if (f < .75) continue;
      var L = shrink(I, f), all = [];
      for (var y = 0; y + T0 <= L.h; y++) for (var x = 0; x + T0 <= L.w; x++) {
        var v = ncc(L, x, y, T); if (v > .28) all.push({ v: v, x: x * f, y: y * f, s: s });
      }
      all.sort(function (a, b) { return b.v - a.v; });
      for (var q = 0, kept = []; q < all.length && kept.length < 4; q++) {
        if (kept.every(function (k) { return Math.abs(k.x - all[q].x) + Math.abs(k.y - all[q].y) > s * .35; })) kept.push(all[q]);
      }
      hits = hits.concat(kept);
    }
    if (!near) [48, 72, 96].forEach(function (z) { [32, 64, 96, 128, 192].forEach(function (m) { /* các vị trí Gemini hay đặt logo */
      if (R - m - z > 4) hits.push({ v: 0, x: R - m - z, y: R - m - z, s: z });
    }); });
    function scan(h, ks, d, dens) {
      var b = { v: -1 };
      ks.forEach(function (k) {
        var n = Math.round(h.s * k), Tn = template(n), st = Math.max(1, Math.round(n / dens));
        for (var dy = -d; dy <= d; dy += st) for (var dx = -d; dx <= d; dx += st) {
          var X = Math.round(h.x + h.s * (1 - k) / 2) + dx, Y = Math.round(h.y + h.s * (1 - k) / 2) + dy;
          if (X < 2 || Y < 2 || X + n + 3 > I.w || Y + n + 3 > I.h) continue;
          var v = ncc(I, X, Y, Tn); if (v > b.v) b = { v: v, x: X, y: Y, s: n };
        }
      });
      return b;
    }
    function gain(p) {
      var raw = edgeCost(I, { x: p.x, y: p.y, s: p.s, g: 0 }), m = raw;
      [.3, .45, .6, .75, 1].forEach(function (g) { m = Math.min(m, edgeCost(I, { x: p.x, y: p.y, s: p.s, g: g })); });
      return raw > 12 ? 1 - m / raw : 0;
    }
    /* vòng 1: chấm điểm nhanh; vòng 2: dò kỹ các ứng viên tốt nhất */
    var pool = hits.map(function (h) {
      var b = scan(h, [1], Math.ceil(h.s / T0) + 1, 99);
      if (b.v < 0) return { r: -1 };
      b.r = b.v + gain(b) * .5; return b;
    }).filter(function (b) { return b.r > 0; }).sort(function (a, b) { return b.r - a.r; });
    var win = null;
    pool.slice(0, 6).forEach(function (h) {
      var b = scan(h, [.92, .96, 1, 1.04, 1.08], 4, 99);
      if (b.v < 0) return;
      var p = fit(I, b); p.v = b.v; p.drop = 1 - p.cost / (p.raw || 1);
      p.rank = p.v * .5 + p.drop * .5;
      if (p.raw > 12 && (!win || p.rank > win.rank)) win = p;
    });
    if (!win) return null;
    var okAuto = win.drop > .55 && win.v > .45 && win.raw > 12, okNear = win.drop > .3 && win.v > .3;
    if (win.drop > .3) { /* ảnh nén làm nhoè viền: đo lại độ đậm ở khoảng cách xa hơn */
      var gap = Math.max(3, Math.round(win.s / 14)), g1 = win.g, c1 = Infinity;
      for (var gg = win.g * .8; gg <= Math.min(1.25, win.g * 1.35); gg += .01) { var cc = edgeCost(I, { x: win.x, y: win.y, s: win.s, g: gg }, gap); if (cc < c1) { c1 = cc; g1 = gg; } }
      win.gFar = g1;
    }
    win.found = near ? okNear : okAuto;
    win.x += ox; win.y += oy;
    return win;
  }

  function clean(ctx, p, lossy) {
    if (lossy && p.gFar) p = { x: p.x, y: p.y, s: p.s, g: p.gFar };
    var pad = 5, x0 = Math.floor(p.x) - pad, y0 = Math.floor(p.y) - pad, n = Math.ceil(p.s) + pad * 2 + 1;
    x0 = Math.max(0, Math.min(ctx.canvas.width - n, x0)); y0 = Math.max(0, Math.min(ctx.canvas.height - n, y0));
    var im = ctx.getImageData(x0, y0, n, n), d = im.data, a = renderMask(n, p.x - x0, p.y - y0, p.s), i, r, c, k;
    for (i = 0; i < a.length; i++) {
      var al = Math.min(.95, a[i] * p.g); if (al < .004) continue;
      for (k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(255, Math.round((d[i * 4 + k] - 255 * al) / (1 - al))));
    }
    if (lossy) { /* ảnh nén mất dữ liệu ở viền: lấy lại từ vùng lân cận không dính viền */
      var e = new Float32Array(n * n), src = new Uint8ClampedArray(d);
      for (r = 1; r < n - 1; r++) for (c = 1; c < n - 1; c++) { i = r * n + c; e[i] = p.g * Math.hypot(a[i + 1] - a[i - 1], a[i + n] - a[i - n]); }
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
        i = r * n + c; var w = Math.min(1, e[i] / .10); if (w < .2) continue;
        var S = [0, 0, 0], t = 0;
        for (var y = Math.max(0, r - 5); y <= Math.min(n - 1, r + 5); y++) for (var x = Math.max(0, c - 5); x <= Math.min(n - 1, c + 5); x++) {
          var j = y * n + x, q = Math.exp(-((y - r) * (y - r) + (x - c) * (x - c)) / 12) * Math.pow(Math.max(.001, 1 - Math.min(1, e[j] / .06)), 2);
          t += q; for (k = 0; k < 3; k++) S[k] += q * src[j * 4 + k];
        }
        if (t > .01) for (k = 0; k < 3; k++) d[i * 4 + k] = src[i * 4 + k] * (1 - w) + S[k] / t * w;
      }
    }
    ctx.putImageData(im, x0, y0);
  }

  /* Dùng cho ảnh mẫu */
  function stamp(ctx, p) {
    var n = Math.ceil(p.s) + 2, im = ctx.getImageData(p.x, p.y, n, n), a = renderMask(n, 0, 0, p.s);
    for (var i = 0; i < a.length; i++) for (var k = 0; k < 3; k++) im.data[i * 4 + k] = im.data[i * 4 + k] * (1 - a[i] * p.g) + 255 * a[i] * p.g;
    ctx.putImageData(im, p.x, p.y);
  }

  /* chữ Nga chuyển sang chữ Latinh, chữ Hán giữ nguyên */
  var CYR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  function slug(s) {
    return s.toLowerCase().normalize('NFC').replace(/[а-яё]/g, function (c) { return CYR[c]; }).replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9一-鿿]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
  }

  var CRC = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c; } return t; })();
  function zip(files) { /* ảnh đã nén sẵn nên chỉ đóng gói, không nén thêm */
    var parts = [], dir = [], off = 0, D = new Date(), enc = new TextEncoder();
    var tm = D.getHours() << 11 | D.getMinutes() << 5 | D.getSeconds() >> 1, dt = (D.getFullYear() - 1980) << 9 | (D.getMonth() + 1) << 5 | D.getDate();
    files.forEach(function (f) {
      var b = f.bytes, c = 0xFFFFFFFF, nm = enc.encode(f.name); for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
      function head(central) {
        var h = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 2 : 0;
        h.setUint32(0, central ? 0x02014b50 : 0x04034b50, true); if (central) h.setUint16(4, 20, true);
        h.setUint16(4 + o, 20, true); h.setUint16(6 + o, 0x800, true); h.setUint16(10 + o, tm, true); h.setUint16(12 + o, dt, true);
        h.setUint32(14 + o, c, true); h.setUint32(18 + o, b.length, true); h.setUint32(22 + o, b.length, true); h.setUint16(26 + o, nm.length, true);
        if (central) h.setUint32(42, off, true);
        return new Uint8Array(h.buffer);
      }
      dir.push(head(true), nm); parts.push(head(false), nm, b); off += 30 + nm.length + b.length;
    });
    var ds = dir.reduce(function (s, p) { return s + p.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ds, true); e.setUint32(16, off, true);
    return new Blob(parts.concat(dir, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }

  /* Ghi dấu "ảnh do AI tạo" theo chuẩn IPTC (DigitalSourceType) vào WebP, JPG, PNG */
  var XMP = '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';
  function join(list) { var n = list.reduce(function (s, a) { return s + a.length; }, 0), o = new Uint8Array(n), p = 0; list.forEach(function (a) { o.set(a, p); p += a.length; }); return o; }
  function ascii(s) { return new TextEncoder().encode(s); }
  function u32(v, le) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v, le); return b; }
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function markAI(blob, w, h) {
    return blob.arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf), x = ascii(XMP), out;
      if (b[0] === 0xFF && b[1] === 0xD8) {
        var body = join([ascii('http://ns.adobe.com/xap/1.0/\0'), x]), n = body.length + 2;
        out = join([b.subarray(0, 2), new Uint8Array([0xFF, 0xE1, n >> 8, n & 255]), body, b.subarray(2)]);
      } else if (b[0] === 0x89 && b[1] === 0x50) {
        var d = join([ascii('iTXtXML:com.adobe.xmp'), new Uint8Array(5), x]);
        out = join([b.subarray(0, 33), u32(d.length - 4), d, u32(crc(d)), b.subarray(33)]);
      } else if (b[0] === 0x52 && b[8] === 0x57) {
        var first = String.fromCharCode(b[12], b[13], b[14], b[15]), rest = b.subarray(12), head;
        if (first === 'VP8X') { head = rest.slice(0, 18); head[8] |= 4; rest = rest.subarray(18); }
        else {
          head = new Uint8Array(18); head.set(ascii('VP8X')); head[4] = 10;
          head[8] = 4 | (first === 'VP8L' && (b[24] & 0x10) ? 0x10 : 0);
          [w - 1, h - 1].forEach(function (v, i) { head[12 + i * 3] = v & 255; head[13 + i * 3] = v >> 8 & 255; head[14 + i * 3] = v >> 16 & 255; });
        }
        var data = join([head, rest, ascii('XMP '), u32(x.length, true), x, new Uint8Array(x.length & 1)]);
        out = join([ascii('RIFF'), u32(data.length + 4, true), ascii('WEBP'), data]);
      } else throw new Error('mark');
      return new Blob([out], { type: blob.type });
    });
  }

  root.AnhAI = { markAI: markAI, loadMask: loadMask, detect: detect, clean: clean, stamp: stamp, slug: slug, zip: zip, canvas: canvas };
})(window);
