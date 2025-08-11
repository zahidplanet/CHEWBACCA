## TODO: define the convolutional neural network architecture

import torch
from torch.autograd import Variable
import torch.nn as nn
import torch.nn.functional as F
# can use the below import should you choose to initialize the weights of your Net
import torch.nn.init as I


class Net(nn.Module):

    def __init__(self):
        super().__init__()

        # ───────── feature extractor ─────────
        self.conv1 = nn.Conv2d(1, 32, 5)      # Udacity: first edge finder
                                              # Pipeline: detects stud / pipe edges
        self.pool  = nn.MaxPool2d(2, 2)       # Udacity: reduce size, add invariance
                                              # Pipeline: keeps inference fast on Jetson

        self.conv2 = nn.Conv2d(32, 64, 3)     # Udacity: combine edges → small shapes
                                              # Pipeline: finds screws, elbows

        self.conv3 = nn.Conv2d(64, 128, 3)    # Udacity: bigger motifs (eyes)
                                              # Pipeline: full fixture patterns
        
        self.conv4 = nn.Conv2d(128, 256, 3)   # extra depth for fine curvature
                                              # future: complex MEP clusters


        # ───────── classifier head ─────────
        self.fc1   = nn.Linear(256 * 12 * 12, 256)  
        self.drop  = nn.Dropout(0.2)                 
        self.fc2   = nn.Linear(256, 136)            
                                                     

    def forward(self, x):
        # conv-relu-pool stack
        x = self.pool(F.relu(self.conv1(x)))   # 224 → 110     (edges)
        x = self.pool(F.relu(self.conv2(x)))   # 110 → 53      (small shapes)
        x = self.pool(F.relu(self.conv3(x)))   # 53  → 26      (motifs)
        x = self.pool(F.relu(self.conv4(x)))  # 26→11
        
        # flatten for dense layers
        x = x.view(x.size(0), -1)              # Udacity: required before FC
                                              # Pipeline: universal step for any head
        x = self.drop(F.relu(self.fc1(x)))     # dense reasoning + dropout
        return self.fc2(x)                     # Udacity: 136 coords
                                              # Pipeline: replace for new task outputs

    